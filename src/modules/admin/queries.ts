import { sql } from "kysely";
import { db, type Db } from "@/core/db/client";
import { settingsPresence } from "@/core/env";
import { redactSecrets } from "@/core/backup";
import { likeTerm } from "@/core/text";

const redactNote = <T extends { note?: string } | null>(v: T): T => (v?.note ? { ...v, note: redactSecrets(v.note) } : v);

/** Newest first; a quoted code finds its row (SPEC §Administration · 1). */
/** Faults newest first, the same fault repeated folded into one row: `code` is its newest, `codes` every one, `count` how many,
 *  `first` when it began. Twenty identical rows hid the one that mattered (Rohit's screenshot, 2026-10-17). */
export async function faults(opts: { code?: string; includeCleared?: boolean; limit?: number } = {}) {
  let q = db().selectFrom("faults as f").leftJoin("persons as p", "p.id", "f.person_id").leftJoin("persons as by", "by.id", "f.cleared_by")
    .select(["f.id", "f.code", "f.at", "f.route", "f.message", "f.request_id", "f.seen_at", "f.cleared_at", "p.email as person_email", "by.email as cleared_by_email"])
    .orderBy("f.at", "desc").limit(1000);
  if (opts.code) {
    // a quoted code finds the whole fault, its repeats included: Mark seen and Clear act on every repeat, so the row says how many
    // there are instead of "1" (G.md D13). The row carries the quoted code so the operator sees the one they searched for.
    const hit = await db().selectFrom("faults").select(["route", "message"]).where("code", "=", opts.code).executeTakeFirst();
    q = hit ? q.where("f.message", "=", hit.message).where((e) => hit.route === null ? e("f.route", "is", null) : e("f.route", "=", hit.route)) : q.where("f.code", "=", opts.code);
  } else if (!opts.includeCleared) q = q.where("f.cleared_at", "is", null);
  const groups = new Map<string, Awaited<ReturnType<typeof q.execute>>[number] & { codes: string[]; count: number; first: Date }>();
  for (const r of await q.execute()) {
    const key = `${r.route}\u0000${r.message}\u0000${r.cleared_at ? "cleared" : r.seen_at ? "seen" : "new"}`;
    const g = groups.get(key);
    if (g) { g.codes.push(r.code); g.count++; g.first = r.at; } else groups.set(key, { ...r, codes: [r.code], count: 1, first: r.at });
  }
  const list = [...groups.values()].map((g) => (opts.code && g.codes.includes(opts.code) ? { ...g, code: opts.code } : g)).slice(0, opts.limit ?? 100);
  // a fault about a hold names the job it pays for, so the operator can open it instead of reading a uuid
  const holdIds = [...new Set(list.flatMap((g) => g.message.match(/hold ([0-9a-f-]{36})/)?.[1] ?? []))];
  const jobs = holdIds.length ? await db().selectFrom("holds").innerJoin("jobs", "jobs.id", "holds.job_id").select(["holds.id", "jobs.code", "jobs.title"]).where("holds.id", "in", holdIds).execute() : [];
  return list.map((g) => { const j = jobs.find((x) => g.message.includes(x.id)); return { ...g, job: j ? { code: j.code, title: j.title } : null }; });
}

/** Explicit failure, never an empty list (SPEC §Administration · 3, U2). */
export async function dbReachable(instance: Db = db()): Promise<{ ok: true; ms: number } | { ok: false; error: string }> {
  const t0 = Date.now();
  try {
    await Promise.race([
      sql`select 1`.execute(instance),
      new Promise((_, rej) => setTimeout(() => rej(new Error("no answer within 3 s")), 3000)),
    ]);
    return { ok: true, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function hostSettings() {
  return settingsPresence();
}

/** Every link with the companies it produced and what each went on to do (events count). */
export async function inviteLinks() {
  const links = await db().selectFrom("invite_links as l").innerJoin("persons as p", "p.id", "l.created_by")
    .select(["l.id", "l.code", "l.cap", "l.used", "l.note", "l.revoked_at", "l.created_at", "p.email as made_by"]).orderBy("l.created_at", "desc").execute();
  // a person who joined with no company still used the link: left join, so the list and the "used" count agree (audit 2026-11-10)
  const uses = await db().selectFrom("invite_uses as u").leftJoin("companies as c", "c.id", "u.company_id").innerJoin("persons as p", "p.id", "u.person_id")
    .select(["u.invite_link_id", "u.at", "c.id as company_id", "c.name", "c.handle", "c.state", "p.email",
      // what a company went on to do: acts it performed, plus acts done to it (its own join is one of those); counted per company by index,
      // not by grouping every event on the platform (25 F-16)
      sql<number>`(select count(*) from events e where e.actor_company_id = c.id) + (select count(*) from events e where e.actor_company_id is null and e.subject_type = 'company' and e.subject_id = c.id)`.as("acts")])
    .orderBy("u.at", "desc").execute();
  return links.map((l) => ({ ...l, uses: uses.filter((u) => u.invite_link_id === l.id).map((u) => ({ ...u, acts: Number(u.acts ?? 0) })) }));
}

/** Rows per page of the audit log and of the members list (27 S-15). */
export const OPS_PAGE = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const term = (s: string | undefined) => (s ?? "").trim().slice(0, 120);

export async function auditLog(limit = 200) {
  return (await auditPage({ limit })).rows;
}

/** A page of the audit log, newest first. `before` is the last row's id on the previous page (keyset on at, id), so every action can be
 *  reached; `who` matches the operator's email or name, `action` the act's key or part of it, `subject` a subject id or kind (27 S-15). */
export async function auditPage(opts: { before?: string; who?: string; action?: string; subject?: string; limit?: number } = {}) {
  const limit = Math.max(1, Math.min(opts.limit ?? OPS_PAGE, 500));
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const who = term(opts.who); const action = term(opts.action); const subject = term(opts.subject);
  const got = await db().selectFrom("admin_actions as a").innerJoin("persons as p", "p.id", "a.actor_person_id")
    .select(["a.id", "a.at", "a.action", "a.subject_type", "a.subject_id", "a.reason", "a.data", "p.email as actor_email", "p.name as actor_name"])
    .$if(!!who, (q) => q.where((eb) => eb.or([eb("p.email", "ilike", `%${likeTerm(who)}%`), eb("p.name", "ilike", `%${likeTerm(who)}%`)])))
    .$if(!!action, (q) => q.where("a.action", "ilike", `%${likeTerm(action)}%`))
    .$if(!!subject, (q) => q.where((eb) => UUID.test(subject) ? eb("a.subject_id", "=", subject) : eb("a.subject_type", "=", subject.toLowerCase())))
    .$if(!!before, (q) => q.where(sql<boolean>`exists (select 1 from admin_actions b where b.id = ${before}::uuid and (a.at, a.id) < (b.at, b.id))`))
    .orderBy("a.at", "desc").orderBy("a.id", "desc").limit(limit + 1).execute();
  const rows = got.slice(0, limit);
  return { rows, next: got.length > limit ? rows[rows.length - 1]!.id : null };
}

export async function pendingPlans() {
  // the investor plans' payments wait on the same list (0091); activateSubscription knows either kind by its id
  const investor = await db().selectFrom("investor_subscriptions as s").innerJoin("companies as c", "c.id", "s.company_id").innerJoin("investor_plans as p", "p.code", "s.plan_code")
    .select(["s.id", "s.plan_code", "s.rail", "s.rail_ref", "s.created_at", "c.name", sql<string>`case when s.months = 6 then coalesce(p.six_months_minor, p.monthly_minor) else p.monthly_minor end`.as("monthly_minor"), "p.currency"])
    .where("s.state", "=", "pending").orderBy("s.created_at").execute();
  const company = await db().selectFrom("subscriptions as s").innerJoin("companies as c", "c.id", "s.company_id").innerJoin("plans as p", "p.code", "s.plan_code").select(["s.id", "s.plan_code", "s.rail", "s.rail_ref", "s.created_at", "c.name", "p.monthly_minor", "p.currency"]).where("s.state", "=", "pending").orderBy("s.created_at").execute();
  return [...company, ...investor].sort((a, z) => +a.created_at - +z.created_at);
}

/** A page of companies for the operator, newest first, keyset on (created_at, id) by the last row's id; `q` finds a name or a handle (27 S-15). */
export async function companiesPage(opts: { state?: string; q?: string; before?: string; limit?: number } = {}) {
  const limit = Math.max(1, Math.min(opts.limit ?? OPS_PAGE, 500));
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const find = term(opts.q).replace(/^@/, "");
  const got = await db().selectFrom("companies as c")
    .leftJoin(db().selectFrom("memberships").select(["company_id", sql<number>`count(*)`.as("people")]).where("removed_at", "is", null).groupBy("company_id").as("m"), (j) => j.onRef("m.company_id", "=", "c.id"))
    .select(["c.id", "c.handle", "c.name", "c.state", "c.state_reason", "c.created_at", "m.people"])
    .$if(!!opts.state, (q) => q.where("c.state", "=", opts.state!))
    .$if(!!find, (q) => q.where((eb) => eb.or([eb("c.name", "ilike", `%${likeTerm(find)}%`), eb("c.handle", "ilike", `%${likeTerm(find)}%`)])))
    .$if(!!before, (q) => q.where(sql<boolean>`exists (select 1 from companies b where b.id = ${before}::uuid and (c.created_at, c.id) < (b.created_at, b.id))`))
    .orderBy("c.created_at", "desc").orderBy("c.id", "desc").limit(limit + 1).execute();
  const rows = got.slice(0, limit).map((r) => ({ ...r, people: Number(r.people ?? 0) }));
  return { rows, next: got.length > limit ? rows[rows.length - 1]!.id : null };
}

export async function companyForOps(id: string) {
  const c = await db().selectFrom("companies").selectAll().where("id", "=", id).executeTakeFirst();
  if (!c) return null;
  const members = await db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id")
    .select(["m.role", "m.created_at", "m.removed_at", "p.id as person_id", "p.email", "p.name", "p.verified_at", "p.state"]).where("m.company_id", "=", id).orderBy("m.created_at").execute();
  const actions = await db().selectFrom("admin_actions as a").innerJoin("persons as p", "p.id", "a.actor_person_id")
    .select(["a.at", "a.action", "a.reason", "a.data", "p.email as actor_email"]).where("a.subject_type", "=", "company").where("a.subject_id", "=", id).orderBy("a.at", "desc").execute();
  return { ...c, members, actions };
}

/** What the operator's People page can be narrowed to. */
export const PEOPLE_FILTERS: Record<string, string> = { none: "On no company", unconfirmed: "Email not confirmed", suspended: "Suspended" };
/** Every account, on a company or on none, by name or email, newest first (status report 2026-12-11, B11). For an operator's page only. */
export async function peoplePage(opts: { q?: string; only?: string; before?: string; limit?: number } = {}) {
  const limit = Math.max(1, Math.min(opts.limit ?? OPS_PAGE, 500));
  const before = opts.before && UUID.test(opts.before) ? opts.before : null;
  const find = term(opts.q);
  const on = sql<boolean>`exists (select 1 from memberships m where m.person_id = p.id and m.removed_at is null)`;
  const got = await db().selectFrom("persons as p").select(["p.id", "p.name", "p.email", "p.state", "p.verified_at", "p.suspended_at", "p.is_operator", "p.created_at",
    sql<string[]>`coalesce((select array_agg(c.name order by m.created_at) from memberships m join companies c on c.id = m.company_id where m.person_id = p.id and m.removed_at is null), '{}')`.as("companies")])
    .$if(opts.only === "none", (q) => q.where((eb) => eb.not(on)).where("p.state", "<>", "deleted"))
    .$if(opts.only === "unconfirmed", (q) => q.where("p.verified_at", "is", null).where("p.state", "<>", "deleted"))
    .$if(opts.only === "suspended", (q) => q.where("p.suspended_at", "is not", null))
    .$if(!!find, (q) => q.where((eb) => eb.or([eb("p.name", "ilike", `%${likeTerm(find)}%`), eb(sql<string>`p.email::text`, "ilike", `%${likeTerm(find)}%`)])))
    .$if(!!before, (q) => q.where(sql<boolean>`exists (select 1 from persons b where b.id = ${before}::uuid and (p.created_at, p.id) < (b.created_at, b.id))`))
    .orderBy("p.created_at", "desc").orderBy("p.id", "desc").limit(limit + 1).execute();
  const rows = got.slice(0, limit);
  return { rows, next: got.length > limit ? rows[rows.length - 1]!.id : null };
}

/** One person, with the companies they are on, where they are signed in and what was done about them (B11). For an operator's page only. */
export async function personForOps(id: string) {
  const p = await db().selectFrom("persons").select(["id", "name", "email", "state", "verified_at", "suspended_at", "suspended_reason", "is_operator", "totp_enabled_at", "created_at"]).where("id", "=", id).executeTakeFirst();
  if (!p) return null;
  const [companies, sessions, actions, trail] = await Promise.all([
    db().selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.id", "c.name", "c.handle", "c.state", "m.role", "m.removed_at"]).where("m.person_id", "=", id).orderBy("m.created_at").execute(),
    db().selectFrom("sessions").select(["id", "device_label", "last_seen_at"]).where("person_id", "=", id).where("revoked_at", "is", null).where("expires_at", ">", new Date()).orderBy("last_seen_at", "desc").limit(50).execute(),
    db().selectFrom("admin_actions as a").innerJoin("persons as o", "o.id", "a.actor_person_id").select(["a.at", "a.action", "a.reason", "a.data", "o.email as actor_email"]).where("a.subject_type", "=", "person").where("a.subject_id", "=", id).orderBy("a.at", "desc").limit(100).execute(),
    db().selectFrom("events").select(["id", "name", "at"]).where("actor_person_id", "=", id).orderBy("at", "desc").limit(50).execute(),
  ]);
  return { ...p, companies, sessions, actions, trail };
}

export async function opsCounts() {
  const [openFaults, pendingChecks, openTickets, failedMail, dueJobs, failedJobs] = await Promise.all([
    db().selectFrom("faults").select(sql<number>`count(*)`.as("n")).where("cleared_at", "is", null).executeTakeFirst(),
    db().selectFrom("identity_checks").select(sql<number>`count(*)`.as("n")).where("state", "=", "started").executeTakeFirst(),
    db().selectFrom("support_tickets").select(sql<number>`count(*)`.as("n")).where("state", "=", "open").executeTakeFirst(),
    db().selectFrom("mail_outbox").select(sql<number>`count(*)`.as("n")).where("state", "=", "failed").executeTakeFirst(),
    db().selectFrom("jobs_queue").select(sql<number>`count(*)`.as("n")).where("done_at", "is", null).where("failed_at", "is", null).executeTakeFirst(),
    db().selectFrom("jobs_queue").select(sql<number>`count(*)`.as("n")).where("failed_at", "is not", null).executeTakeFirst(),
  ]);
  const n = (r: { n: number } | undefined) => Number(r?.n ?? 0);
  return { openFaults: n(openFaults), pendingChecks: n(pendingChecks), openTickets: n(openTickets), failedMail: n(failedMail), dueJobs: n(dueJobs), failedJobs: n(failedJobs) };
}

/** Queue, schedules, outbox and the last restore drill, for /ops/platform (SPEC §Platform · 5, 9). */
export async function platformStatus() {
  const [queue, schedules, outbox, drill, backup] = await Promise.all([
    db().selectFrom("jobs_queue").select(["kind", sql<number>`count(*) filter (where done_at is null and failed_at is null)`.as("waiting"), sql<number>`count(*) filter (where failed_at is not null)`.as("failed"), sql<number>`count(*) filter (where done_at is not null)`.as("done"), sql<Date | null>`max(done_at)`.as("last_done")]).groupBy("kind").orderBy("kind").execute(),
    db().selectFrom("schedules").selectAll().orderBy("name").execute(),
    db().selectFrom("mail_outbox").select(["state", sql<number>`count(*)`.as("n")]).groupBy("state").execute(),
    db().selectFrom("settings_kv").select("value").where("scope", "=", "ops").where("key", "=", "last_restore_drill").executeTakeFirst(),
    db().selectFrom("settings_kv").select("value").where("scope", "=", "ops").where("key", "=", "last_backup").executeTakeFirst(),
  ]);
  const failedMail = await db().selectFrom("mail_outbox").select(["id", "to_email", "template", "error", "attempts", "created_at"]).where("state", "=", "failed").orderBy("created_at", "desc").limit(20).execute();
  const failedJobs = (await db().selectFrom("jobs_queue").select(["id", "kind", "error", "attempts", "failed_at"]).where("failed_at", "is not", null).orderBy("failed_at", "desc").limit(20).execute()).map((j) => ({ ...j, error: j.error && redactSecrets(j.error) }));
  return {
    queue: queue.map((q) => ({ ...q, waiting: Number(q.waiting), failed: Number(q.failed), done: Number(q.done) })),
    schedules, outbox: outbox.map((o) => ({ state: o.state, n: Number(o.n) })), failedMail, failedJobs,
    // redacted again on the way out: a note stored before the redactor existed must not show a connection string's password
    drill: redactNote((drill?.value ?? null) as null | { at: string; ok: boolean; seconds: number; tables: Record<string, [number, number]>; note?: string }),
    backup: redactNote((backup?.value ?? null) as null | { at: string; ok: boolean; bytes: number; where: string; note?: string }),
  };
}

/** The moderation queue: reports and appeals, oldest open first (SPEC §Administration · 4, U3). */
export async function reportsQueue() {
  const reports = await db().selectFrom("reports as r").innerJoin("companies as c", "c.id", "r.by_company_id").leftJoin("persons as o", "o.id", "r.owner_person_id")
    .select(["r.id", "r.kind", "r.subject_id", "r.reason", "r.evidence", "r.state", "r.decision", "r.decision_reason", "r.created_at", "c.name as by_name", "o.email as owner_email"]).orderBy(sql`case when r.state in ('open', 'appealed') then 0 when r.state = 'in_review' then 1 else 2 end`).orderBy("r.created_at").limit(200).execute();
  const appeals = await db().selectFrom("appeals as a").innerJoin("companies as c", "c.id", "a.company_id").select(["a.id", "a.about", "a.body", "a.state", "a.decision", "a.created_at", "c.name as by_name"]).orderBy("a.created_at").limit(100).execute();
  return { reports, appeals };
}

/** The last 24 hours in numbers the team reads on /ops/platform (SPEC §Platform: error rates readable by the team): counted from the tables, never a sampled figure. */
export async function activityDay() {
  const since = new Date(Date.now() - 86400_000);
  const n = async (q: Promise<{ n: number | string | bigint } | undefined>) => Number((await q)?.n ?? 0);
  const [events, faults, mailSent, mailFailed, posted, accepted, confirmed, paid] = await Promise.all([
    n(db().selectFrom("events").select(db().fn.countAll().as("n")).where("at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("faults").select(db().fn.countAll().as("n")).where("at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("mail_outbox").select(db().fn.countAll().as("n")).where("state", "=", "sent").where("created_at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("mail_outbox").select(db().fn.countAll().as("n")).where("state", "=", "failed").where("created_at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("events").select(db().fn.countAll().as("n")).where("name", "=", "job.posted").where("at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("events").select(db().fn.countAll().as("n")).where("name", "=", "job.accepted").where("at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("events").select(db().fn.countAll().as("n")).where("name", "=", "job.confirmed").where("at", ">=", since).executeTakeFirst()),
    n(db().selectFrom("events").select(db().fn.countAll().as("n")).where("name", "=", "job.paid").where("at", ">=", since).executeTakeFirst()),
  ]);
  return { events, faults, mailSent, mailFailed, posted, accepted, confirmed, paid, faultRate: events ? faults / events : 0 };
}

/** A text an operator published (admin.setPlatformText), or null. Read inside or outside a transaction. */
export async function platformText(key: "bank_details" | "usdc_address", tx?: Db): Promise<string | null> {
  const row = await (tx ?? db()).selectFrom("settings_kv").select("value").where("scope", "=", "platform").where("key", "=", key).executeTakeFirst();
  const v = row?.value;
  return typeof v === "string" && v.trim() ? v : null;
}

/** The operator's board (/ops): where every hold sits on its way from the payer to the holder, how many jobs are in each state,
 *  and the newest things that need a person. Counted from the tables on each load; amounts per currency, never converted. */
export async function opsBoard() {
  const bucket = sql<string>`case
    when state = 'pending' and rail_ref is null then 'awaiting'
    when state = 'pending' then 'claimed'
    when state = 'held' then 'held'
    when state = 'frozen' then 'frozen'
    when state in ('released', 'split', 'refunded') and rail_release_ref is null then 'to_send'
    when state in ('released', 'split') then 'sent'
    when state = 'refunded' then 'returned'
    else 'other' end`;
  const [money, jobs, payouts, people, companies, latest, reports, appeals, plans] = await Promise.all([
    db().selectFrom("holds").select([bucket.as("bucket"), "currency", sql<string>`sum(case when state = 'split' then coalesce(payee_minor, 0) + coalesce(fee_minor, 0) else amount end)`.as("minor"), sql<number>`count(*)`.as("n")]).groupBy([bucket, "currency"]).execute(), // a split sends its released part; the rest is already the payer's (QA row 26)
    db().selectFrom("jobs").select(["state", sql<number>`count(*)`.as("n")]).groupBy("state").execute(),
    db().selectFrom("payouts").select(["currency", sql<string>`sum(amount)`.as("minor"), sql<number>`count(*)`.as("n")]).where("state", "=", "requested").groupBy("currency").execute(),
    db().selectFrom("persons").select(sql<number>`count(*)`.as("n")).executeTakeFirst(),
    db().selectFrom("companies").select(sql<number>`count(*)`.as("n")).executeTakeFirst(),
    faults({ limit: 5 }), // repeats folded, as the faults page shows them
    db().selectFrom("reports").select(sql<number>`count(*)`.as("n")).where("state", "in", ["open", "appealed", "in_review"]).executeTakeFirst(),
    db().selectFrom("appeals").select(sql<number>`count(*)`.as("n")).where("state", "=", "open").executeTakeFirst(),
    db().selectFrom("subscriptions").select(sql<number>`count(*)`.as("n")).where("state", "=", "pending").executeTakeFirst(),
  ]);
  const steps: Record<string, { n: number; byCurrency: { currency: string; minor: bigint }[] }> = {};
  for (const r of money) { const s = (steps[r.bucket] ??= { n: 0, byCurrency: [] }); s.n += Number(r.n); s.byCurrency.push({ currency: r.currency, minor: BigInt(r.minor) }); }
  return {
    steps,
    jobs: Object.fromEntries(jobs.map((j) => [j.state, Number(j.n)])) as Record<string, number>,
    payouts: { n: payouts.reduce((a, p) => a + Number(p.n), 0), byCurrency: payouts.map((p) => ({ currency: p.currency, minor: BigInt(p.minor) })) },
    people: Number(people?.n ?? 0), companies: Number(companies?.n ?? 0), latest,
    reports: Number(reports?.n ?? 0), appeals: Number(appeals?.n ?? 0), plans: Number(plans?.n ?? 0),
  };
}

/** Rooms whose running company can no longer act (suspended, removed or closed) and that no admin took over: each with its live members,
 *  one of whom an operator hands it to, and the applications waiting on a runner (27 S-6). */
export async function roomsAdrift() {
  const rooms = await db().selectFrom("societies as s").innerJoin("companies as c", "c.id", "s.owner_company_id")
    .select(["s.id", "s.slug", "s.name", "s.member_count", "c.name as owner_name", "c.handle as owner_handle", "c.state as owner_state",
      sql<number>`(select count(*) from society_applications a where a.society_id = s.id and a.state = 'waiting')`.as("waiting")])
    .where("c.state", "not in", ["active", "restricted"]).orderBy("s.name").limit(200).execute();
  if (!rooms.length) return [];
  const members = await db().selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id")
    .select(["m.society_id", "m.company_id", "m.role", "m.joined_at", "c.name", "c.handle"]).where("m.society_id", "in", rooms.map((r) => r.id)).where("m.left_at", "is", null)
    .where("c.state", "in", ["active", "restricted"]).orderBy("m.joined_at").execute();
  return rooms.map((r) => ({ ...r, waiting: Number(r.waiting ?? 0), members: members.filter((m) => m.society_id === r.id) }));
}
