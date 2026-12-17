// The score as it was counted under rules 1 to 5 (identity and the record's own facts to 50, delivery 50, paying 25, upheld message reports
// off). Kept only so a recount that crosses a rule change can split what the event did from what the rule change did (acts/score.ts); the
// score in force is score.ts. Never edited: a rule change is a new rules number in score.ts, not a change here.
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { betaQuantile } from "@/core/stats";
import { realJob } from "@/modules/jobs/queries";
import { countedLicences, verifiedCompany } from "@/core/trust";
import type { Components, Trace } from "./score";

const Q05_PRIOR = betaQuantile(0.05, 2, 2);
const CONDUCT = { each: 5, most: 20, days: 365 } as const;

export async function computeScoreV5(q: Kysely<DB>, companyId: string, rules: number): Promise<{ score: number; components: Components; trace: Trace }> {
  const co = await q.selectFrom("companies").select(["kind", "description", "location", "personal_profile_attached", "demo"]).where("id", "=", companyId).executeTakeFirstOrThrow();
  const owners = await q.selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select(["persons.id", "persons.verified_at", "persons.bio"]).where("memberships.company_id", "=", companyId).where("memberships.removed_at", "is", null).execute();
  const checks = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id", "checked_at"]).where("state", "=", "passed")
    .where((eb) => eb.or([eb("company_id", "=", companyId), ...(owners.length ? [eb("person_id", "in", owners.map((o) => o.id))] : [])])).execute();
  const emailProven = owners.some((o) => o.verified_at !== null);
  const identityPassed = checks.some((c) => c.kind === "person");
  const entityPassed = checks.some((c) => c.kind === "entity" && c.company_id === companyId);
  const verified = rules >= 3 && identityPassed && (co.kind === "individual" || entityPassed);
  const identityPoints = (emailProven ? 8 : 0) + (co.kind === "individual" ? (identityPassed ? 12 : 0) : (identityPassed ? 6 : 0) + (entityPassed ? 6 : 0));

  const fields = await q.selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).executeTakeFirst();
  // a demo company's confirmation never counts for a real company (26 C-3; rules 2). Rules 1 is kept only to split a recount from its event
  const licence = await (rules >= 2 ? countedLicences(q, companyId) : q.selectFrom("licences").where("company_id", "=", companyId).where("confirmed_at", "is not", null)).select("id").executeTakeFirst();
  const document = await q.selectFrom("documents").select("id").where("company_id", "=", companyId).executeTakeFirst();
  const grounds = { description: !!co.description && co.description.length >= 40, location: !!co.location, fields: !!fields, licence: !!licence, document: !!document, personal_profile: co.personal_profile_attached && owners.some((o) => !!o.bio) };
  const profilePoints = Object.values(grounds).filter(Boolean).length * 5;

  // delivery: α = 2 + Σ 1/k per confirmed job (k = nth job with the same counterparty); β = 2 + failures
  // an operator-decided dispute (release or split) is not a delivery the poster counter-signed, so it never raises α (0024)
  // a demo job (or one with a demo company) never raises a real company's score, as pulse() counts none (24 E-8); a demo company's own score reads its demo work
  const allDone = await q.selectFrom("jobs").select(["id", "company_id", "confirmed_at", verifiedCompany(sql.ref("jobs.company_id")).as("poster_verified")]).where("holder_company_id", "=", companyId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false)
    .$if(!co.demo, (x) => x.where(realJob)).orderBy("confirmed_at").execute();
  // work raises delivery only when the company that posted it is verified (Milestones p1 §5, rules 3); a demo company keeps its demo world
  const done = allDone.filter((j) => rules < 3 || co.demo || j.poster_verified);
  const ks = new Map<string, number>();
  const perCounterparty = new Map<string, number>();
  let alpha = 2;
  for (const j of done) { const k = (perCounterparty.get(j.company_id) ?? 0) + 1; perCounterparty.set(j.company_id, k); alpha += 1 / k; ks.set(j.id, k); }
  const failed = await q.selectFrom("events").select(["name", "subject_id", "at"])
    .where((eb) => eb.or([
      eb.and([eb("name", "=", "job.handed_back"), sql<boolean>`(data->>'holderCompanyId') = ${companyId}`, sql<boolean>`coalesce((data->>'beforeDelivery')::boolean, false) = false`]),
      eb.and([eb("name", "=", "dispute.decided"), sql<boolean>`(data->>'decision') = 'refund'`, sql<boolean>`exists (select 1 from jobs j where j.id = events.subject_id and j.holder_company_id = ${companyId})`]),
    ])).orderBy("at").execute();
  const beta = 2 + failed.length;
  const q05 = betaQuantile(0.05, alpha, beta);
  const deliveryPoints = Math.round(50 * Math.max(0, (q05 - Q05_PRIOR) / (1 - Q05_PRIOR)));
  const q95 = betaQuantile(0.95, alpha, beta);
  const deliveryHigh = Math.round(50 * Math.max(0, (q95 - Q05_PRIOR) / (1 - Q05_PRIOR)));

  // paying: holds this company funded and that released within 3 days of confirmation, over confirmed jobs it posted; min 3
  const posted = await q.selectFrom("jobs").leftJoin("holds", "holds.job_id", "jobs.id").select(["jobs.id", "jobs.holder_company_id", "jobs.confirmed_at", "holds.state as hold_state", "holds.released_at", "holds.held_at"]).where("jobs.company_id", "=", companyId).where("jobs.state", "in", ["confirmed", "paid"])
    .where("jobs.decided_by_operator", "=", false).$if(!co.demo, (x) => x.where(realJob)).execute(); // money an operator ordered released is not the poster paying on time
  const paidOnTime = (p: (typeof posted)[number]) => !!(p.hold_state && ["released", "split"].includes(p.hold_state) && p.held_at && p.confirmed_at && p.released_at && new Date(p.released_at).getTime() - new Date(p.confirmed_at).getTime() <= 3 * 86400_000);
  const onTime = posted.filter(paidOnTime).length;
  const payingPoints = posted.length >= 3 ? Math.round(25 * onTime / posted.length) : 0;

  // conduct: a report about a message it sent counts only once an operator upholds it, and not after an appeal reverses it (Capital Tab p4; DEVIATIONS)
  // one conversation counts once however many reports name it (four reports of one thread were the whole −20), and a demo company's
  // report never moves a real company's score (review W3-close)
  const reported = rules < 4 ? [] : await q.selectFrom("reports").innerJoin("companies as by", "by.id", "reports.by_company_id").select(["reports.id", "reports.decided_at", "reports.subject_id"])
    .where((eb) => rules >= 5 ? eb.or([eb("reports.kind", "=", "conversation"), eb.and([eb("reports.kind", "=", "job"), eb.exists(eb.selectFrom("jobs as rj").select("rj.id").where(sql<boolean>`rj.id = reports.subject_id and rj.field_id = 'CP'`))])]) : eb("reports.kind", "=", "conversation"))
    .where("reports.subject_company_id", "=", companyId).where("reports.decision", "=", "upheld")
    .where("reports.decided_at", ">=", new Date(Date.now() - CONDUCT.days * 86400_000)).$if(!co.demo, (x) => x.where("by.demo", "=", false))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("appeals").select("appeals.id").whereRef("appeals.report_id", "=", "reports.id").where("appeals.decision", "=", "upheld")))).orderBy("reports.decided_at").execute();
  const upheld = reported.filter((r, i) => reported.findIndex((x) => x.subject_id === r.subject_id) === i);
  const conductPoints = 0 - Math.min(CONDUCT.most, CONDUCT.each * upheld.length);

  const selfSupplied = identityPoints + profilePoints;
  const selfCap = selfSupplied > 50;
  const base = verified ? 50 : Math.min(50, selfSupplied);
  const score = Math.max(0, Math.min(100, base + deliveryPoints + payingPoints) + conductPoints);
  const band = { lo: score, hi: Math.max(0, Math.min(100, base + deliveryHigh + payingPoints) + conductPoints) };
  const emailAt = owners.map((o) => o.verified_at).filter((d): d is Date => !!d).sort((a, z) => +a - +z)[0] ?? null;
  const trace: Trace = {
    email: emailAt, checks: checks.filter((c) => c.kind === "person" || (c.kind === "entity" && c.company_id === companyId && co.kind !== "individual")).map((c) => ({ kind: c.kind, at: c.checked_at })),
    delivery: allDone.map((j) => ({ jobId: j.id, posterId: j.company_id, at: j.confirmed_at, k: ks.get(j.id) ?? 0, counted: ks.has(j.id) })),
    failures: failed.map((f) => ({ jobId: f.subject_id, name: f.name, at: f.at })),
    paying: posted.map((p) => ({ jobId: p.id, holderId: p.holder_company_id, at: p.confirmed_at, onTime: paidOnTime(p) })),
    conduct: upheld.map((r) => ({ reportId: r.id, at: r.decided_at! })),
    people: [], deductions: { withdrawn: [], cancelled: [], unpaid: [], raises: [], falseVouches: [] },
  };
  return { trace, score, components: {
    band,
    identity: { points: identityPoints, emailProven, identityPassed, entityPassed, ...(rules >= 3 ? { verified } : {}) },
    profile: { points: profilePoints, grounds },
    delivery: { points: deliveryPoints, alpha: Math.round(alpha * 1000) / 1000, beta, q05: Math.round(q05 * 10000) / 10000, confirmed: done.length, failures: beta - 2, counterparties: perCounterparty.size, ...(rules >= 3 ? { unverified: allDone.length - done.length } : {}) },
    paying: { points: payingPoints, onTime, posted: posted.length }, ...(rules >= 4 ? { conduct: { points: conductPoints, upheld: upheld.length } } : {}), selfCap, rules,
  } };
}
