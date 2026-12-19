// Background handlers: jobs.expire (hourly; also tells both sides of a taken job gone overdue), searches.evaluate (every 10 minutes), searches.daily,
// jobs.chase and jobs.autoApprove (hourly, Checklist 59). Idempotent; registered through core/jobs.
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx, type Tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notify, notifyCompany } from "@/core/notify";
import { searchMatches } from "./queries";
import { capitalMonth } from "./market-queries";
import { marketHref, type SavedSearchParams } from "./search-href";
import { closeHandOns, closeWaiting } from "./acts/move";
import { moveTo, waitOnOwner } from "./acts/route";
import type { JobRoute, OfferStep } from "./route";
import { HAND_ON_DAYS, OVERDUE_GRACE_DAYS, AUTO_APPROVE_DAYS, PAY_IN_CHASE_HOURS } from "./schema";

registerJob("jobs.expire", async () => {
  // open past its deadline with nobody holding it → expired, poster told (design/04 §Job)
  const due = await db().selectFrom("jobs").select(["id", "code", "title", "company_id"]).where("state", "=", "open").where("holder_company_id", "is", null).where("deadline", "<", new Date())
    // a competition whose entries are in is waiting on its winner, not expired (0081); one nobody entered expires as any job does
    .where((eb) => eb.not(eb.exists(eb.selectFrom("competition_entries as e").select("e.id").whereRef("e.job_id", "=", "jobs.id").where("e.state", "=", "in")))).limit(500).execute();
  for (const j of due) {
    await tx(async (t) => {
      const r = await t.updateTable("jobs").set({ state: "expired" }).where("id", "=", j.id).where("state", "=", "open").executeTakeFirst();
      if (!Number(r.numUpdatedRows)) return;
      await closeHandOns(t, j, "The job expired.");
      const ev = await emitEvent(t, null, { name: "job.expired", subjectType: "job", subjectId: j.id, data: { code: j.code } });
      // nothing waits on an expired job, and whoever was invited or offered different terms is told (26 N-13)
      await closeWaiting(t, j, { kind: "job.expired", title: `${j.code} expired · ${j.title.slice(0, 40)}`, body: "Its deadline passed with nobody holding it. Your invitation or offer on it is closed.", eventId: ev.id });
      await notifyCompany(t, j.company_id, { category: "jobs", kind: "job.expired", title: `${j.code} expired with nobody holding it`, body: "Re-post it with a new deadline if it still matters.", href: `/jobs/${j.code}`, eventId: ev.id });
    });
  }
  // taken, past its deadline, not delivered: both sides are told once (the job.overdue event is the mark), the poster with its remedy (27 S-2)
  const overdue = await db().selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id"]).where("state", "=", "accepted").where("holder_company_id", "is not", null).where("deadline", "<", new Date())
    .where((eb) => eb.not(eb.exists(eb.selectFrom("events").select("events.id").where("events.subject_type", "=", "job").whereRef("events.subject_id", "=", "jobs.id").where("events.name", "=", "job.overdue")))).limit(500).execute();
  for (const j of overdue) {
    await tx(async (t) => {
      const still = await t.selectFrom("jobs").select("id").where("id", "=", j.id).where("state", "=", "accepted").forUpdate().executeTakeFirst();
      if (!still) return;
      const seen = await t.selectFrom("events").select("id").where("subject_type", "=", "job").where("subject_id", "=", j.id).where("name", "=", "job.overdue").executeTakeFirst();
      if (seen) return;
      const ev = await emitEvent(t, null, { name: "job.overdue", subjectType: "job", subjectId: j.id, data: { code: j.code, holderCompanyId: j.holder_company_id, posterCompanyId: j.company_id } });
      const title = `${j.code} is past its deadline · ${j.title.slice(0, 40)}`;
      await notifyCompany(t, j.holder_company_id!, { category: "jobs", kind: "job.overdue", title, body: `It is not delivered yet. Deliver it, or hand it back with a reason. If it is still not delivered ${OVERDUE_GRACE_DAYS} days after the deadline, the poster can take it back, and that counts as not delivered on your record.`, href: `/jobs/${j.code}`, eventId: ev.id });
      await notifyCompany(t, j.company_id, { category: "jobs", kind: "job.overdue", title, body: `The holder has not delivered it. Ask in the job room. If it is still not delivered ${OVERDUE_GRACE_DAYS} days after the deadline, you can take it back from the job page; any held money goes back to you.`, href: `/jobs/${j.code}`, eventId: ev.id });
    });
  }
  // a hand-on the poster agreed lapses when the receiver leaves it unanswered for HAND_ON_DAYS, so it never blocks the holder (review 23 R-2)
  const lapsed = await db().selectFrom("hand_ons as h").innerJoin("jobs as j", "j.id", "h.job_id").select(["h.id", "h.from_company_id", "h.to_company_id", "j.id as job_id", "j.code", "j.company_id"])
    .where("h.state", "=", "poster_agreed").where("h.decided_at", "<", new Date(Date.now() - HAND_ON_DAYS * 86400_000)).limit(500).execute();
  for (const h of lapsed) {
    await tx(async (t) => {
      const r = await t.updateTable("hand_ons").set({ state: "withdrawn" }).where("id", "=", h.id).where("state", "=", "poster_agreed").executeTakeFirst();
      if (!Number(r.numUpdatedRows)) return;
      const ev = await emitEvent(t, null, { name: "job.hand_on_withdrawn", subjectType: "job", subjectId: h.job_id, data: { code: h.code, handOnId: h.id, by: "lapsed" } });
      for (const c of [h.from_company_id, h.company_id, h.to_company_id]) await notifyCompany(t, c, { category: "jobs", kind: "job.hand_on_withdrawn", title: `The hand-on of ${h.code} lapsed`, body: `The receiving company did not answer within ${HAND_ON_DAYS} days. The job stays with its holder, who can propose another.`, href: `/jobs/${h.code}`, eventId: ev.id });
    });
  }
});

/** Searches per step: the queue's cursor carries the rest, so a big table never outruns the step budget and runs twice at once (24 L-14). */
export const SEARCH_BATCH = 50;

type Search = Awaited<ReturnType<typeof dailySearches>>[number];
// a plan whose alerts come at once (Plans p2 "Saved searches and alerts": Free daily, Operator and House instant). A search for raises
// (field CP) follows the investor plan instead (Capital Tab: "match alerts: weekly digest on Investor, instant on Investor Pro")
const RAISES = sql<boolean>`coalesce(saved_searches.params->>'field', '') = 'CP'`;
const proInvestor = sql<boolean>`exists (select 1 from companies c where c.id = saved_searches.company_id and c.investor_plan = 'investor_pro')`;
const instant = sql<boolean>`(case when ${RAISES} then ${proInvestor} else coalesce((select (p.features->>'instant_alerts')::boolean from companies c join plans p on p.code = c.plan where c.id = saved_searches.company_id), false) end)`;
/** A raise search on the Investor plan runs once a week, as its digest; any other daily search runs every day. */
const due = sql<boolean>`(not ${RAISES} or (saved_searches.last_run_at is null or saved_searches.last_run_at < now() - interval '7 days'))`;

/** Saved searches on a plan that alerts once a day, whose saver is still in the company. */
function dailySearches() {
  return db().selectFrom("saved_searches").selectAll("saved_searches")
    .where((eb) => eb.exists(eb.selectFrom("memberships as m").select("m.id").whereRef("m.person_id", "=", "saved_searches.person_id").whereRef("m.company_id", "=", "saved_searches.company_id").where("m.removed_at", "is", null)))
    .where(sql<boolean>`not ${instant}`).where(due).execute();
}

/** Re-run one search as its saver and move its watermark inside `t`; the jobs new since the last run, or none if another run moved it first. */
async function freshFor(t: Tx, s: Search, now: Date) {
  const p = s.params as SavedSearchParams;
  const rows = await searchMatches(p, { personId: s.person_id, companyId: s.company_id, operator: false });
  // the watermark is the newest posting already announced, not the clock: a job posted while this ran is told on the next run, once
  const since = s.seen_until ?? s.last_run_at ?? new Date(0);
  const fresh = rows.filter((r) => r.posted_at && new Date(r.posted_at) > new Date(since) && r.holder_company_id === null);
  const newest = fresh.reduce<Date>((m, r) => (new Date(r.posted_at!) > m ? new Date(r.posted_at!) : m), new Date(since));
  // claimed against the watermark it was read with: a second run at the same moment finds it moved and tells nobody twice
  const won = await t.updateTable("saved_searches").set({ last_run_at: now, last_seen_count: rows.length, seen_until: newest }).where("id", "=", s.id)
    .where((eb) => (s.seen_until === null ? eb("seen_until", "is", null) : eb("seen_until", "=", s.seen_until))).executeTakeFirst();
  return Number(won.numUpdatedRows) ? fresh : [];
}

registerJob("searches.evaluate", async (_payload, { cursor }) => {
  // a saved search is re-run as its saver; new matches since the last run become one notification (SPEC §The market · 7, U4)
  // only a saver still in the company: a person removed from it stops hearing about its members-only and room jobs (P2-6). The search is
  // kept, not deleted, so it comes back if they are taken on again; market() below reads as them, so an alert names only what they may see now
  const after = typeof cursor === "string" ? cursor : null;
  const searches = await db().selectFrom("saved_searches").selectAll("saved_searches")
    .where((eb) => eb.exists(eb.selectFrom("memberships as m").select("m.id").whereRef("m.person_id", "=", "saved_searches.person_id").whereRef("m.company_id", "=", "saved_searches.company_id").where("m.removed_at", "is", null)))
    .where(instant) // a Free company's searches wait for searches.daily
    .$if(after !== null, (q) => q.where("saved_searches.id", ">", after!)).orderBy("saved_searches.id").limit(SEARCH_BATCH).execute();
  const now = new Date();
  for (const s of searches) {
    await tx(async (t) => {
      const fresh = await freshFor(t, s, now);
      if (!fresh.length) return;
      await notify(t, { personId: s.person_id, companyId: s.company_id, category: "jobs", kind: "search.matched", title: `${fresh.length} new ${fresh.length === 1 ? "job matches" : "jobs match"} "${s.name}"`, body: fresh.slice(0, 3).map((r) => `${r.code} ${r.title}`).join(" · "), href: marketHref(s.params as SavedSearchParams) });
    });
  }
  return searches.length < SEARCH_BATCH ? { done: true } : { done: false, cursor: searches[searches.length - 1]!.id };
});

registerJob("searches.daily", async () => {
  // a Free company's searches, run once a day: each saver hears one notice naming every search that found something new (Plans p2)
  const now = new Date();
  const bySaver = new Map<string, Search[]>();
  for (const s of await dailySearches()) bySaver.set(`${s.company_id}:${s.person_id}`, [...(bySaver.get(`${s.company_id}:${s.person_id}`) ?? []), s]);
  for (const searches of bySaver.values()) {
    await tx(async (t) => {
      const found: { s: Search; n: number }[] = [];
      for (const s of searches) { const fresh = await freshFor(t, s, now); if (fresh.length) found.push({ s, n: fresh.length }); }
      if (!found.length) return;
      const total = found.reduce((n, f) => n + f.n, 0); const first = found[0]!.s;
      const raises = found.every((f) => (f.s.params as SavedSearchParams).field === "CP"); // the Investor plan's weekly raise digest
      await notify(t, { personId: first.person_id, companyId: first.company_id, category: "jobs", kind: "search.daily", title: raises ? `${total} new ${total === 1 ? "raise matches" : "raises match"} your alerts this week` : `${total} new ${total === 1 ? "job matches" : "jobs match"} your saved searches today`,
        body: found.map((f) => `"${f.s.name}": ${f.n}`).join(" · "), href: found.length === 1 ? marketHref(first.params as SavedSearchParams) : "/market/saved" });
    });
  }
});

/** On the first of the month: each checked investor's Capital report (Capital Tab, Investor and Investor Pro: "a monthly report on the
 *  Capital tab: new raises, raises closed, and how ratings moved"), over the raises its plan reads, said once to the company. */
registerJob("capital.monthly", async () => {
  const month = new Date(Date.now() - 86_400_000).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const investors = await db().selectFrom("companies as c").select("c.id").where("c.investor_plan", "is not", null).where("c.state", "=", "active")
    .where((eb) => eb.exists(eb.selectFrom("identity_checks as ic").select("ic.id").whereRef("ic.company_id", "=", "c.id").where("ic.kind", "=", "investor").where("ic.state", "=", "passed"))).execute();
  for (const c of investors) {
    const m = await capitalMonth(c.id, 30);
    if (!m.opened && !m.closed && !m.ratings) continue; // a quiet month says nothing
    await tx((t) => notifyCompany(t, c.id, { category: "jobs", kind: "capital.monthly", title: `Your Capital report for ${month}`,
      body: `${m.opened} new raise${m.opened === 1 ? "" : "s"}, ${m.closed} closed, ${m.ratings} rating${m.ratings === 1 ? "" : "s"} (${m.recommend} recommend)${m.top ? `. Most recommended: ${m.top.title}` : ""}.`,
      href: m.top ? `/jobs/${m.top.code}` : "/capital" }));
  }
});

/** Each morning: a pipeline reminder that has come due (0118, Investor Pro) tells the person who set it, once, with the raise and its note. */
registerJob("capital.reminders", async () => {
  const due = await db().selectFrom("raise_pipeline as r").innerJoin("jobs as j", "j.id", "r.job_id").select(["r.company_id", "r.job_id", "r.updated_by", "r.note", "r.stage", "j.code", "j.title"])
    .where("r.remind_on", "<=", sql<Date>`current_date`).where("r.reminded_at", "is", null).limit(500).execute();
  for (const r of due) await tx(async (t) => {
    const fresh = await t.updateTable("raise_pipeline").set({ reminded_at: new Date() }).where("company_id", "=", r.company_id).where("job_id", "=", r.job_id).where("reminded_at", "is", null).returning("job_id").executeTakeFirst();
    if (!fresh) return;
    await notify(t, { personId: r.updated_by, companyId: r.company_id, category: "jobs", kind: "capital.reminder", title: `Reminder: ${r.title.slice(0, 80)}`, body: r.note ? r.note.slice(0, 240) : "You asked to be reminded about this raise.", href: `/jobs/${r.code}#pipeline` });
  });
});

// Routing (Checklist 50): a job offered to the team, to people the owner knows or to the owner's own choice waits 48 hours. Nobody taking it,
// it moves on to its next step if the owner allowed that, else it waits on the owner (to-do list). A job somebody asked to take is a
// decision for the owner, so it waits on them too. Hourly; each job in its own transaction, locked and checked again.
registerJob("jobs.routeMove", async () => {
  const due = await db().selectFrom("jobs").select("id").where("state", "=", "open").where("route_until", "<=", new Date()).where("holder_company_id", "is", null)
    .where("team_person_id", "is", null).where("route_held", "=", false).where("route_waiting_at", "is", null).orderBy("route_until").limit(500).execute();
  for (const d of due) {
    await tx(async (t) => {
      const j = await t.selectFrom("jobs").select(["id", "code", "title", "company_id", "route", "route_next", "route_moves_on", "route_until", "visibility", "society_id", "state", "holder_company_id", "team_person_id", "route_held", "route_waiting_at"]).where("id", "=", d.id).forUpdate().executeTakeFirst();
      if (!j || j.state !== "open" || j.holder_company_id || j.team_person_id || j.route_held || j.route_waiting_at || !j.route_until || j.route_until > new Date()) return;
      const emit = (e: Parameters<typeof emitEvent>[2]) => emitEvent(t, null, e);
      const asked = await t.selectFrom("counter_offers").select("id").where("job_id", "=", j.id).where("state", "=", "proposed").executeTakeFirst();
      const [next, ...rest] = j.route_next as JobRoute[];
      if (asked || !j.route_moves_on || !next || next === "contest" || next === "capital") return waitOnOwner(t, emit, j);
      await moveTo(t, null, emit, j, next as OfferStep, rest, { why: "time" });
    });
  }
});

/** A person of the company to stand for it on an automatic confirmation: the one who acted on the job (`prefer`) while still an owner or
 *  manager there, else its longest-standing owner; never someone who also runs the other side (the one-side rule, 0039). */
async function seatOf(t: Tx, companyId: string, otherCompanyId: string, prefer: (string | null)[]): Promise<string | null> {
  const rows = await t.selectFrom("memberships as m").select(["m.person_id", "m.role"]).where("m.company_id", "=", companyId).where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"])
    .where((eb) => eb.not(eb.exists(eb.selectFrom("memberships as o").select("o.id").whereRef("o.person_id", "=", "m.person_id").where("o.company_id", "=", otherCompanyId).where("o.removed_at", "is", null).where("o.role", "in", ["owner", "manager"]))))
    .orderBy("m.created_at").execute();
  for (const p of prefer) if (p && rows.some((r) => r.person_id === p)) return p;
  return (rows.find((r) => r.role === "owner") ?? rows[0])?.person_id ?? null;
}

/** Delivered work not answered within AUTO_APPROVE_DAYS is approved automatically and its money released, as the fee rules say (Take-Rate
 *  §5.11; Checklist 59.5). A side that has not confirmed is confirmed for it, marked "no answer"; a dispute raised in time stops it. */
export async function autoApprove(now = new Date()): Promise<number> {
  const due = await db().selectFrom("jobs").select("id").where("state", "=", "delivered").where("delivered_at", "<", new Date(now.getTime() - AUTO_APPROVE_DAYS * 86400_000)).where("holder_company_id", "is not", null).limit(200).execute();
  let n = 0;
  for (const { id } of due) await tx(async (t) => {
    const j = await t.selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "state", "price", "currency", "criteria"]).where("id", "=", id).forUpdate().executeTakeFirst();
    if (!j || j.state !== "delivered" || !j.holder_company_id) return;
    const have = await t.selectFrom("confirmations").select(["by_company_id", "by_person_id"]).where("job_id", "=", j.id).execute();
    const [terms, delivery] = await Promise.all([
      t.selectFrom("terms_confirmations").select("by_person_id").where("job_id", "=", j.id).orderBy("at", "desc").limit(1).executeTakeFirst(),
      t.selectFrom("job_deliveries").select("by_person_id").where("job_id", "=", j.id).orderBy("created_at", "desc").limit(1).executeTakeFirst(),
    ]);
    const sides = [{ co: j.company_id, other: j.holder_company_id, prefer: [terms?.by_person_id ?? null] }, { co: j.holder_company_id, other: j.company_id, prefer: [delivery?.by_person_id ?? null] }];
    const criteria = Array.isArray(j.criteria) ? j.criteria.length : 0;
    // every seat is found before anything is written, so a side with nobody leaves the job as it was (QA 17 Dec A1)
    const seats: { co: string; person: string }[] = [];
    for (const s of sides) {
      if (have.some((h) => h.by_company_id === s.co)) continue;
      const taken = [...have.map((h) => h.by_person_id), ...seats.map((x) => x.person)];
      const person = await seatOf(t, s.co, s.other, s.prefer.filter((p) => !taken.includes(p ?? "")));
      if (!person) return; // nobody can stand for that side any more: an operator sees it in the delivered queue
      seats.push({ co: s.co, person });
    }
    for (const { co, person } of seats) {
      if (criteria) await t.insertInto("criterion_ticks").values(Array.from({ length: criteria }, (_, i) => ({ job_id: j.id, criterion: i, by_company_id: co, by_person_id: person }))).onConflict((oc) => oc.doNothing()).execute();
      await t.insertInto("confirmations").values({ job_id: j.id, by_company_id: co, by_person_id: person, note: `Approved automatically: no answer within ${AUTO_APPROVE_DAYS} days of delivery.`, automatic: "no_answer" }).execute();
      have.push({ by_company_id: co, by_person_id: person });
      await emitEvent(t, null, { name: "job.confirmed_by", subjectType: "job", subjectId: j.id, data: { code: j.code, byCompanyId: co, automatic: "no_answer" } });
    }
    await t.updateTable("jobs").set({ state: "confirmed", confirmed_at: now }).where("id", "=", j.id).execute();
    const ev = await emitEvent(t, null, { name: "job.confirmed", subjectType: "job", subjectId: j.id, data: { code: j.code, posterCompanyId: j.company_id, holderCompanyId: j.holder_company_id, price: j.price.toString(), currency: j.currency, automatic: "no_answer" } });
    const held = await t.selectFrom("holds").select("state").where("job_id", "=", j.id).where("state", "<>", "failed").orderBy("created_at", "desc").executeTakeFirst();
    const money = held?.state === "released" ? ", and the held money is released" : held?.state === "pending" ? "; the money was never paid in, so nothing is released yet" : "";
    for (const co of [j.company_id, j.holder_company_id]) await notifyCompany(t, co, { category: "jobs", kind: "job.auto_approved", title: `${j.code} was approved automatically`, body: `The delivery had no answer within ${AUTO_APPROVE_DAYS} days, so it is approved as the fee rules say${money}. It is on both records.`, href: `/jobs/${j.code}`, eventId: ev.id });
    n++;
  });
  return n;
}
registerJob("jobs.autoApprove", async () => { await autoApprove(); });

type Chase = "pay_in" | "halfway" | "due_soon";
/** Pantara AI chases progress once at each point (Checklist 59.4): money not paid in a day after someone was approved (the owner), halfway to
 *  the deadline and a day before it (the worker). The job.chased event with its kind is the mark, so nobody is chased twice. */
export async function chase(now = new Date()): Promise<number> {
  const chased = (kind: Chase) => sql<boolean>`exists (select 1 from events e where e.subject_type = 'job' and e.subject_id = jobs.id and e.name = 'job.chased' and e.data->>'kind' = ${kind})`;
  const base = () => db().selectFrom("jobs").select(["id", "code", "title", "company_id", "holder_company_id", "deadline", "accepted_at", "price", "currency"]).where("state", "=", "accepted").where("holder_company_id", "is not", null);
  const [payIn, half, soon] = await Promise.all([
    base().where("accepted_at", "<", new Date(now.getTime() - PAY_IN_CHASE_HOURS * 3600_000)).where((eb) => eb.exists(eb.selectFrom("holds").select("holds.id").whereRef("holds.job_id", "=", "jobs.id").where("holds.state", "=", "pending"))).where(sql<boolean>`not ${chased("pay_in")}`).limit(200).execute(),
    base().where("deadline", ">", now).where(sql<boolean>`accepted_at + (deadline - accepted_at) / 2 <= ${now}`).where(sql<boolean>`deadline - ${now}::timestamptz > interval '1 day'`).where(sql<boolean>`not ${chased("halfway")}`).limit(200).execute(),
    base().where("deadline", ">", now).where("deadline", "<=", new Date(now.getTime() + 86400_000)).where(sql<boolean>`not ${chased("due_soon")}`).limit(200).execute(),
  ]);
  let n = 0;
  const once = (j: (typeof payIn)[number], kind: Chase, to: string, title: string, body: string) => tx(async (t) => {
    const still = await t.selectFrom("jobs").select("id").where("id", "=", j.id).where("state", "=", "accepted").forUpdate().executeTakeFirst();
    if (!still) return;
    if (await t.selectFrom("events").select("id").where("subject_type", "=", "job").where("subject_id", "=", j.id).where("name", "=", "job.chased").where(sql<string>`data->>'kind'`, "=", kind).executeTakeFirst()) return;
    const ev = await emitEvent(t, null, { name: "job.chased", subjectType: "job", subjectId: j.id, data: { code: j.code, kind } });
    await notifyCompany(t, to, { category: "jobs", kind: `job.chased.${kind}`, title, body, href: `/jobs/${j.code}`, eventId: ev.id });
    n++;
  });
  for (const j of payIn) await once(j, "pay_in", j.company_id, `Pay in for ${j.code} so the work can start`, `${j.title.slice(0, 80)}: the money is not held yet. Pay it in from the job page; the worker knows it is safe to start once it is.`);
  for (const j of half) await once(j, "halfway", j.holder_company_id!, `Halfway to the deadline of ${j.code}`, `How is it going? Tick the checks done so far, or say in the job room what is left. It is due ${j.deadline!.toISOString().slice(0, 10)}.`);
  for (const j of soon) await once(j, "due_soon", j.holder_company_id!, `${j.code} is due within a day`, `Deliver it from the job page with the work attached, or tell the owner in the job room if it needs longer.`);
  return n;
}
registerJob("jobs.chase", async () => { await chase(); });
