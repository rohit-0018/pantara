// Background handlers: jobs.expire (hourly) and searches.evaluate (every 10 minutes). Idempotent; registered through core/jobs.
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { notify } from "@/core/notify";
import { market } from "./queries";
import { marketHref, type SavedSearchParams } from "./search-href";
import { dayEdge } from "@/core/params";
import { DEFAULT_FMT } from "@/core/when";
import { closeHandOns } from "./acts/move";
import { tellCompany } from "./acts/accept";
import { HAND_ON_DAYS } from "./schema";

registerJob("jobs.expire", async () => {
  // open past its deadline with nobody holding it → expired, poster told (design/04 §Job)
  const due = await db().selectFrom("jobs").select(["id", "code", "title", "company_id"]).where("state", "=", "open").where("holder_company_id", "is", null).where("deadline", "<", new Date()).limit(500).execute();
  for (const j of due) {
    await tx(async (t) => {
      const r = await t.updateTable("jobs").set({ state: "expired" }).where("id", "=", j.id).where("state", "=", "open").executeTakeFirst();
      if (!Number(r.numUpdatedRows)) return;
      await t.updateTable("job_invitations").set({ state: "withdrawn" }).where("job_id", "=", j.id).where("state", "=", "sent").execute(); // nothing waits on an expired job
      await t.updateTable("counter_offers").set({ state: "superseded" }).where("job_id", "=", j.id).where("state", "=", "proposed").execute();
      await closeHandOns(t, j, "The job expired.");
      const ev = await emitEvent(t, null, { name: "job.expired", subjectType: "job", subjectId: j.id, data: { code: j.code } });
      const people = await t.selectFrom("memberships").select("person_id").where("company_id", "=", j.company_id).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
      for (const p of people) await notify(t, { personId: p.person_id, companyId: j.company_id, category: "jobs", kind: "job.expired", title: `${j.code} expired with nobody holding it`, body: "Re-post it with a new deadline if it still matters.", href: `/jobs/${j.code}`, eventId: ev.id });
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
      for (const c of [h.from_company_id, h.company_id, h.to_company_id]) await tellCompany(t, c, { category: "jobs", kind: "job.hand_on_withdrawn", title: `The hand-on of ${h.code} lapsed`, body: `The receiving company did not answer within ${HAND_ON_DAYS} days. The job stays with its holder, who can propose another.`, href: `/jobs/${h.code}`, eventId: ev.id });
    });
  }
});

/** Searches per step: the queue's cursor carries the rest, so a big table never outruns the step budget and runs twice at once (24 L-14). */
export const SEARCH_BATCH = 50;

registerJob("searches.evaluate", async (_payload, { cursor }) => {
  // a saved search is re-run as its saver; new matches since the last run become one notification (SPEC §The market · 7, U4)
  // only a saver still in the company: a person removed from it stops hearing about its members-only and room jobs (P2-6). The search is
  // kept, not deleted, so it comes back if they are taken on again; market() below reads as them, so an alert names only what they may see now
  const after = typeof cursor === "string" ? cursor : null;
  const searches = await db().selectFrom("saved_searches").selectAll("saved_searches")
    .where((eb) => eb.exists(eb.selectFrom("memberships as m").select("m.id").whereRef("m.person_id", "=", "saved_searches.person_id").whereRef("m.company_id", "=", "saved_searches.company_id").where("m.removed_at", "is", null)))
    .$if(after !== null, (q) => q.where("saved_searches.id", ">", after!)).orderBy("saved_searches.id").limit(SEARCH_BATCH).execute();
  const now = new Date();
  for (const s of searches) {
    const p = s.params as SavedSearchParams;
    // read the way the Market reads the same address: "due by" a day takes in that whole day, a price range is in one currency
    const { rows } = await market({ q: p.q, field: p.field, priceMin: p.priceMin ? BigInt(p.priceMin) : undefined, priceMax: p.priceMax ? BigInt(p.priceMax) : undefined, currency: p.currency, paymentKind: p.paymentKind, state: p.state, dueBefore: dayEdge(p.dueBefore, DEFAULT_FMT.timezone, "end"), limit: 100 }, { personId: s.person_id, companyId: s.company_id, operator: false });
    // the watermark is the newest posting already announced, not the clock: a job posted while this ran is told on the next run, once
    const since = s.seen_until ?? s.last_run_at ?? new Date(0);
    const fresh = rows.filter((r) => r.posted_at && new Date(r.posted_at) > new Date(since) && r.holder_company_id === null);
    const newest = fresh.reduce<Date>((m, r) => (new Date(r.posted_at!) > m ? new Date(r.posted_at!) : m), new Date(since));
    await tx(async (t) => {
      // claimed against the watermark it was read with: a second run at the same moment finds it moved and tells nobody twice
      const won = await t.updateTable("saved_searches").set({ last_run_at: now, last_seen_count: rows.length, seen_until: newest }).where("id", "=", s.id)
        .where((eb) => (s.seen_until === null ? eb("seen_until", "is", null) : eb("seen_until", "=", s.seen_until))).executeTakeFirst();
      if (!fresh.length || !Number(won.numUpdatedRows)) return;
      await notify(t, { personId: s.person_id, companyId: s.company_id, category: "jobs", kind: "search.matched", title: `${fresh.length} new job${fresh.length === 1 ? "" : "s"} match "${s.name}"`, body: fresh.slice(0, 3).map((r) => `${r.code} ${r.title}`).join(" · "), href: marketHref(p) });
    });
  }
  return searches.length < SEARCH_BATCH ? { done: true } : { done: false, cursor: searches[searches.length - 1]!.id };
});
