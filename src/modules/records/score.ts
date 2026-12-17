// The Trust Score, 0–100 (Checklist 69-71; design/56; design/04 §The score). It comes only from things that can be checked, in four parts:
//   1. Checked officially (up to 25): email, identity, a work email at the company's own domain, the company and licence registers, and
//      proof of a closed raise.
//   2. Confirmed by clients (up to 40): paid jobs the client ticked as done, when the client is verified; a repeat client's 2nd job counts
//      half, the 3rd a third. A member who only takes work counts this up to 60 instead.
//   3. Confirmed by people (up to 15): claims confirmed by people with a checkable link to the fact; each claim once, weighted by the
//      strongest voucher's own score; an account with no checks counts for nothing.
//   4. Paying on time (up to 20): for members who post work.
// and bad behaviour takes points off: upheld reports, withdrawing a job after people asked to take it, cancelling after approval, an unpaid
// invoice, a raise taken down for deceiving investors, and vouching for something proven false. Nothing else adds points: not what members
// say about themselves, recommendations, follows, or ratings without a receipt. Rules 1-5 are kept in score-v5.ts for recounts only.
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { betaQuantile } from "@/core/stats";
import { realJob } from "@/modules/jobs/queries";
import { realSql, notTeamWork } from "@/core/settled";
import { verifiedCompany, accreditedRaiserSql, countedLicences } from "@/core/trust";
import { worksAt, siteDomain } from "@/core/work-email";
import { REGISTER_ONLY, voucherWeight, claimPoints, FALSE_VOUCH_DAYS } from "@/core/claims";
import { personCheckedSql } from "@/core/claims-sql";
import { computeScoreV5 } from "./score-v5";

export type Components = {
  /** Checked officially (rules 6); under rules 1-5, "who they are" */
  identity: { points: number; emailProven: boolean; identityPassed: boolean; entityPassed: boolean; /** the person check and, for a company, the company check passed */ verified?: boolean;
    /** rules 6 */ workEmail?: boolean; licence?: boolean; raise?: boolean; of?: number };
  /** rules 1-5 only: the record's own facts. Rules 6 counts nothing a member says about themselves. */
  profile?: { points: number; grounds: Record<"description" | "location" | "fields" | "licence" | "document" | "personal_profile", boolean> };
  /** Confirmed by clients */
  delivery: { points: number; alpha: number; beta: number; q05: number; confirmed: number; failures: number; counterparties: number; /** confirmed jobs not counted, their poster not verified */ unverified?: number;
    /** rules 6: the ceiling, 60 for a member who only takes work, else 40 */ of?: number; onlyTakes?: boolean };
  /** rules 6: Confirmed by people */
  people?: { points: number; of: number; /** claims that scored */ claims: number; /** confirmations with no checkable link: "a contact says" */ contacts: number };
  paying: { points: number; onTime: number; posted: number; of?: number };
  /** what is taken off, as a negative number; under rules 4-5 upheld message reports only */
  conduct?: { points: number; upheld: number; withdrawn?: number; cancelled?: number; unpaid?: number; raises?: number; falseVouches?: number; falsePoints?: number };
  selfCap?: boolean;
  /** Figure 5: where the score could sit with 90% confidence; narrows as confirmed work grows. The score itself is the cautious end. */
  band?: { lo: number; hi: number };
  /** The rules this was counted under (SCORE_RULES); missing on rows counted before rules were versioned, which is rules 1. */
  rules?: number;
  /** On a history row written because the rules changed, not because of anything the company or its work did: the change, in words (27 R-3). */
  recomputed?: string;
};

/** The scoring rules now in force. Raised whenever a rule changes what counts, with a sentence in RULE_CHANGES, so the first count under
 *  the new rules is written as its own history row and never credited to (or blamed on) the event that happened to set it off (27 R-3). */
export const SCORE_RULES = 6;
export const RULE_CHANGES: Record<number, string> = {
  2: "a demonstration company's confirmation no longer counts", // 26 C-3
  3: "a verified company's checks and facts count 50, and work counts only when the company that posted it is verified", // Milestones p1 §5
  4: "a report about a message it sent, upheld by Pantara, takes 5 off for a year, at most 20", // Capital Tab p4
  5: "a raise of its own reported as deceiving and taken down by Pantara counts the same as an upheld message report", // Capital Tab "Reviews and reports"
  6: "the score now has four parts (checked officially, confirmed by clients, confirmed by people, paying on time), what a company says about itself no longer counts, and withdrawing after asks, cancelling after approval, unpaid invoices and false vouches take points off", // Checklist 69-71
};
/** The changes between two rules, in words, for the recount that crosses them. */
export const changesSince = (was: number) => Array.from({ length: Math.max(0, SCORE_RULES - was) }, (_, i) => RULE_CHANGES[was + 1 + i]).filter(Boolean).join("; ") || "the scoring rules changed";

/** The four ceilings (Checklist 69). */
export const PARTS = { checked: 25, clients: 40, clientsOnly: 60, people: 15, paying: 20 } as const;
/** Checked officially, fact by fact: each adds up to 25 for an individual and for a company. */
export const CHECKED = { email: 5, identityIndividual: 10, identityCompany: 6, entity: 4, workEmail: 4, licence: 3, raise: 3 } as const;
/** Paying on time counts from the third confirmed job posted; under that the member counts as one who only takes work. */
export const PAYING_FROM = 3;
/** Upheld reports: 5 each, at most 20, for a year (as before rules 6; Capital Tab p4). */
export const CONDUCT = { each: 5, most: 20, days: 365 } as const;
/** The other deductions (Checklist 70), each for a year except an unpaid invoice, which counts while it stays unpaid. A false vouch costs
 *  the points the claim gave (FALSE_VOUCH_DAYS). The checklist names no figures for these; these are ours (design/DEVIATIONS 2026-12-17). */
export const DEDUCT = { withdrawn: { each: 3, most: 15 }, cancelled: { each: 5, most: 15 }, unpaid: { each: 5, most: 15 }, raise: { each: 10, most: 20 }, days: 365 } as const;

const Q05_PRIOR = betaQuantile(0.05, 2, 2);
const yearAgo = (days = 365) => new Date(Date.now() - days * 86400_000);

/** The score split by part, the one split every screen prints. Under rules 6 `said` is always 0: nothing said counts. Under rules 1-5
 *  checks and the record's own facts counted to 50 together (26 C-8), and `checked` and `said` split that 50. */
export function scoreSplit(c: Pick<Components, "identity"> & Partial<Pick<Components, "profile" | "delivery" | "paying" | "conduct" | "people" | "rules">>) {
  if ((c.rules ?? 0) >= 6) return { checked: c.identity?.points ?? 0, said: 0, delivery: c.delivery?.points ?? 0, people: c.people?.points ?? 0, paying: c.paying?.points ?? 0, conduct: c.conduct?.points ?? 0, supplied: 0 };
  const idp = c.identity?.points ?? 0, prp = c.profile?.points ?? 0;
  const said = Math.min(50, idp + prp) - Math.min(50, idp); const checked = (c.identity?.verified ? 50 : Math.min(50, idp + prp)) - said;
  return { checked, said, delivery: c.delivery?.points ?? 0, people: 0, paying: c.paying?.points ?? 0, conduct: c.conduct?.points ?? 0, supplied: idp + prp };
}

/** The rows behind each part (SPEC l.56 "each point traceable to the event that earned it"): never stored, read with the score. */
export type Trace = {
  email: Date | null; checks: { kind: string; at: Date | null }[];
  delivery: { jobId: string; posterId: string; at: Date | null; k: number; counted: boolean }[];
  failures: { jobId: string; name: string; at: Date }[];
  paying: { jobId: string; holderId: string | null; at: Date | null; onTime: boolean }[];
  conduct: { reportId: string; at: Date }[];
  /** rules 6: each claim confirmed by people, the points it gave and who gave them */
  people: { claimId: string; line: string; points: number; by: string[] }[];
  deductions: {
    withdrawn: { jobId: string; at: Date }[]; cancelled: { jobId: string; at: Date }[]; unpaid: { invoiceId: string; number: string; due: Date }[];
    raises: { jobId: string; at: Date }[]; falseVouches: { vouchId: string; claimId: string | null; at: Date; points: number }[];
  };
};

export async function computeScore(q: Kysely<DB>, companyId: string, rules = SCORE_RULES): Promise<{ score: number; components: Components; trace: Trace }> {
  if (rules < 6) return computeScoreV5(q, companyId, rules);
  const co = await q.selectFrom("companies").select(["kind", "website", "demo"]).where("id", "=", companyId).executeTakeFirstOrThrow();
  const owners = await q.selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select(["persons.id", "persons.email", "persons.verified_at"])
    .where("memberships.company_id", "=", companyId).where("memberships.removed_at", "is", null).execute();
  const ownerIds = owners.map((o) => o.id);
  const checks = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id", "checked_at"]).where("state", "=", "passed")
    .where((eb) => eb.or([eb("company_id", "=", companyId), ...(ownerIds.length ? [eb("person_id", "in", ownerIds)] : [])])).execute();
  const individual = co.kind === "individual";

  // ── 1. Checked officially
  const emailProven = owners.some((o) => o.verified_at !== null);
  const identityPassed = checks.some((c) => c.kind === "person");
  const entityPassed = checks.some((c) => c.kind === "entity" && c.company_id === companyId);
  const verified = identityPassed && (individual || entityPassed);
  const domain = siteDomain(co.website);
  const workEmail = owners.some((o) => o.verified_at !== null && worksAt(o.email, domain));
  const official = await q.selectFrom("claims").select(["kind", "official_by", "official_at"]).where("company_id", "=", companyId).where("state", "=", "live").where("official_by", "is not", null).execute();
  // a licence the register shows: a register-marked claim, or a licence an operator confirmed against its register (core/trust)
  const licence = official.some((c) => c.kind === "licence" && c.official_by === "register") || !!(await countedLicences(q, companyId).select("id").executeTakeFirst());
  const raiseRow = await q.selectNoFrom(accreditedRaiserSql(companyId).as("ok")).executeTakeFirst();
  const raise = !!raiseRow?.ok || official.some((c) => c.official_by === "raise");
  const checkedPoints = Math.min(PARTS.checked, (emailProven ? CHECKED.email : 0) + (individual ? (identityPassed ? CHECKED.identityIndividual : 0) : (identityPassed ? CHECKED.identityCompany : 0) + (entityPassed ? CHECKED.entity : 0))
    + (workEmail ? CHECKED.workEmail : 0) + (licence ? CHECKED.licence : 0) + (raise ? CHECKED.raise : 0));

  // ── 4 first, since it decides 2's ceiling: paying on time, over confirmed jobs it posted, from the third
  const posted = await q.selectFrom("jobs").leftJoin("holds", "holds.job_id", "jobs.id").select(["jobs.id", "jobs.holder_company_id", "jobs.confirmed_at", "holds.state as hold_state", "holds.released_at", "holds.held_at"]).where("jobs.company_id", "=", companyId).where("jobs.state", "in", ["confirmed", "paid"])
    .where("jobs.decided_by_operator", "=", false).where(notTeamWork).$if(!co.demo, (x) => x.where(realJob)).execute(); // money an operator ordered released is not the poster paying on time; team work is nobody paying (Checklist 49.4)
  const paidOnTime = (p: (typeof posted)[number]) => !!(p.hold_state && ["released", "split"].includes(p.hold_state) && p.held_at && p.confirmed_at && p.released_at && new Date(p.released_at).getTime() - new Date(p.confirmed_at).getTime() <= 3 * 86400_000);
  const onTime = posted.filter(paidOnTime).length;
  const onlyTakes = posted.length < PAYING_FROM;
  const payingPoints = onlyTakes ? 0 : Math.round(PARTS.paying * onTime / posted.length);

  // ── 2. Confirmed by clients: α = 2 + Σ 1/k per confirmed job (k = nth job with the same client); β = 2 + failures. An operator-decided
  // dispute is not a delivery the client counter-signed (0024); a demo job never raises a real company's score (24 E-8); work counts only
  // when the client is verified (Milestones p1 §5)
  const clientsOf = onlyTakes ? PARTS.clientsOnly : PARTS.clients;
  const allDone = await q.selectFrom("jobs").select(["id", "company_id", "confirmed_at", verifiedCompany(sql.ref("jobs.company_id")).as("poster_verified")]).where("holder_company_id", "=", companyId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false)
    .where(notTeamWork).$if(!co.demo, (x) => x.where(realJob)).orderBy("confirmed_at").execute();
  const done = allDone.filter((j) => co.demo || j.poster_verified);
  const ks = new Map<string, number>();
  const perClient = new Map<string, number>();
  let alpha = 2;
  for (const j of done) { const k = (perClient.get(j.company_id) ?? 0) + 1; perClient.set(j.company_id, k); alpha += 1 / k; ks.set(j.id, k); }
  const failed = await q.selectFrom("events").select(["name", "subject_id", "at"])
    .where((eb) => eb.or([
      eb.and([eb("name", "=", "job.handed_back"), sql<boolean>`(data->>'holderCompanyId') = ${companyId}`, sql<boolean>`coalesce((data->>'beforeDelivery')::boolean, false) = false`]),
      eb.and([eb("name", "=", "dispute.decided"), sql<boolean>`(data->>'decision') = 'refund'`, sql<boolean>`exists (select 1 from jobs j where j.id = events.subject_id and j.holder_company_id = ${companyId})`]),
    ])).orderBy("at").execute();
  const beta = 2 + failed.length;
  const q05 = betaQuantile(0.05, alpha, beta), q95 = betaQuantile(0.95, alpha, beta);
  const scaled = (x: number) => Math.round(clientsOf * Math.max(0, (x - Q05_PRIOR) / (1 - Q05_PRIOR)));
  const clientPoints = scaled(q05), clientHigh = scaled(q95);

  // ── 3. Confirmed by people: each live claim on this record (the company's page and its people's cards) that someone with a checkable link
  // confirmed, once, at the strongest voucher's weight. A register-only claim never scores here (item 85); a voucher on this company never
  // counts (blocked at the act too); a demonstration voucher never moves a real company
  const confirmations = await q.selectFrom("vouches as v").innerJoin("claims as c", "c.id", "v.claim_id").innerJoin("companies as vc", "vc.id", "v.from_company_id").innerJoin("persons as vp", "vp.id", "v.offered_by_person_id")
    .select(["c.id as claim_id", "c.line", "v.link", "vc.score", "vc.name as company_name", "vp.name as person_name", personCheckedSql(sql.ref("v.offered_by_person_id")).as("checked")])
    .where("c.company_id", "=", companyId).where("c.state", "=", "live").where("c.kind", "not in", [...REGISTER_ONLY])
    .where("v.kind", "=", "confirmation").where("v.state", "=", "confirmed").where("v.proven_false_at", "is", null).where("v.from_company_id", "<>", companyId)
    .$if(ownerIds.length > 0, (x) => x.where("v.offered_by_person_id", "not in", ownerIds))
    .$if(!co.demo, (x) => x.where("vc.demo", "=", false)).execute();
  const best = new Map<string, { line: string; points: number; by: string[] }>();
  let contacts = 0;
  for (const v of confirmations) {
    if (!v.link) { contacts++; continue; } // "a contact says": shown, never counted
    const pts = claimPoints(voucherWeight(!!v.checked, v.score));
    const now = best.get(v.claim_id) ?? { line: v.line, points: 0, by: [] };
    if (pts > 0) now.by.push(v.person_name ?? v.company_name);
    now.points = Math.max(now.points, pts);
    best.set(v.claim_id, now);
  }
  const scoredClaims = [...best.entries()].filter(([, b]) => b.points > 0);
  const peoplePoints = Math.min(PARTS.people, Math.round(scoredClaims.reduce((s, [, b]) => s + b.points, 0)));

  // ── Points off. Upheld reports about a message it sent or a claim it made, for a year, not after an appeal reversed them; one conversation
  // counts once however many reports name it, and a demo company's report never moves a real company's score (review W3-close)
  const reported = await q.selectFrom("reports").innerJoin("companies as by", "by.id", "reports.by_company_id").select(["reports.id", "reports.decided_at", "reports.subject_id"])
    .where("reports.kind", "in", ["conversation", "claim"]).where("reports.subject_company_id", "=", companyId).where("reports.decision", "=", "upheld")
    .where("reports.decided_at", ">=", yearAgo(CONDUCT.days)).$if(!co.demo, (x) => x.where("by.demo", "=", false))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("appeals").select("appeals.id").whereRef("appeals.report_id", "=", "reports.id").where("appeals.decision", "=", "upheld")))).orderBy("reports.decided_at").execute();
  const upheld = reported.filter((r, i) => reported.findIndex((x) => x.subject_id === r.subject_id) === i);
  // a job it withdrew after people asked to take it (a request to take, or a counter-offer, from another company before it was withdrawn)
  const withdrawn = await q.selectFrom("events as e").innerJoin("jobs as j", "j.id", "e.subject_id").select(["j.id", "e.at"])
    .where("e.name", "=", "job.withdrawn").where("e.actor_person_id", "is not", null).where("j.company_id", "=", companyId).where("e.at", ">=", yearAgo(DEDUCT.days))
    .where(sql<boolean>`exists (select 1 from counter_offers co where co.job_id = j.id and co.by_company_id <> j.company_id and co.created_at <= e.at)`)
    .$if(!co.demo, (x) => x.where(realSql("j"))).orderBy("e.at").execute();
  // a job it cancelled alone after approving a worker (jobs.cancel); cancelling together with the worker is agreed, not taken off
  const cancelled = await q.selectFrom("events as e").innerJoin("jobs as j", "j.id", "e.subject_id").select(["j.id", "e.at"])
    .where("e.name", "=", "job.cancelled").where(sql<boolean>`e.data->>'by' = 'poster'`).where("j.company_id", "=", companyId).where("e.at", ">=", yearAgo(DEDUCT.days))
    .$if(!co.demo, (x) => x.where(realSql("j"))).orderBy("e.at").execute();
  // an invoice to it that is past its due date and still unpaid: it counts until it is paid or void
  const unpaid = await q.selectFrom("invoices").select(["id", "number", "due_at"]).where("to_company_id", "=", companyId).where("state", "=", "issued")
    .where("due_at", "is not", null).where("due_at", "<", sql<Date>`now()`).orderBy("due_at").execute();
  // a raise of its own taken down by Pantara for deceiving investors, unless an appeal against that report was upheld
  const raises = await q.selectFrom("events as e").innerJoin("jobs as j", "j.id", "e.subject_id").select(["j.id", "e.at"])
    .where("e.name", "=", "job.taken_down").where("j.company_id", "=", companyId).where("e.at", ">=", yearAgo(DEDUCT.days))
    .where(sql<boolean>`not exists (select 1 from appeals a where a.report_id::text = e.data->>'reportId' and a.decision = 'upheld')`).orderBy("e.at").execute();
  // vouching for something proven false: what the claim gave, for a year (item 87)
  const falseVouches = await q.selectFrom("vouches").select(["id", "claim_id", "proven_false_at", "points_lost"]).where("from_company_id", "=", companyId)
    .where("proven_false_at", ">=", yearAgo(FALSE_VOUCH_DAYS)).orderBy("proven_false_at").execute();
  const falsePoints = Math.ceil(falseVouches.reduce((s, v) => s + Number(v.points_lost ?? 0), 0));
  const capped = (n: number, d: { each: number; most: number }) => Math.min(d.most, d.each * n);
  const off = capped(upheld.length, CONDUCT) + capped(withdrawn.length, DEDUCT.withdrawn) + capped(cancelled.length, DEDUCT.cancelled) + capped(unpaid.length, DEDUCT.unpaid) + capped(raises.length, DEDUCT.raise) + falsePoints;
  const conductPoints = 0 - off;

  const earned = checkedPoints + clientPoints + peoplePoints + payingPoints;
  const score = Math.max(0, Math.min(100, earned) - off);
  const band = { lo: score, hi: Math.max(0, Math.min(100, checkedPoints + clientHigh + peoplePoints + payingPoints) - off) };
  const emailAt = owners.map((o) => o.verified_at).filter((d): d is Date => !!d).sort((a, z) => +a - +z)[0] ?? null;
  const trace: Trace = {
    email: emailAt, checks: checks.filter((c) => c.kind === "person" || c.kind === "raise_closed" || (c.kind === "entity" && c.company_id === companyId && !individual)).map((c) => ({ kind: c.kind, at: c.checked_at })),
    delivery: allDone.map((j) => ({ jobId: j.id, posterId: j.company_id, at: j.confirmed_at, k: ks.get(j.id) ?? 0, counted: ks.has(j.id) })),
    failures: failed.map((f) => ({ jobId: f.subject_id, name: f.name, at: f.at })),
    paying: posted.map((p) => ({ jobId: p.id, holderId: p.holder_company_id, at: p.confirmed_at, onTime: paidOnTime(p) })),
    conduct: upheld.map((r) => ({ reportId: r.id, at: r.decided_at! })),
    people: scoredClaims.map(([claimId, b]) => ({ claimId, line: b.line, points: b.points, by: b.by })),
    deductions: {
      withdrawn: withdrawn.map((w) => ({ jobId: w.id, at: w.at })), cancelled: cancelled.map((c) => ({ jobId: c.id, at: c.at })),
      unpaid: unpaid.map((u) => ({ invoiceId: u.id, number: u.number, due: u.due_at! })), raises: raises.map((r) => ({ jobId: r.id, at: r.at })),
      falseVouches: falseVouches.map((v) => ({ vouchId: v.id, claimId: v.claim_id, at: v.proven_false_at!, points: Number(v.points_lost ?? 0) })),
    },
  };
  return { trace, score, components: {
    band, rules,
    identity: { points: checkedPoints, of: PARTS.checked, emailProven, identityPassed, entityPassed, verified, workEmail, licence, raise },
    delivery: { points: clientPoints, of: clientsOf, onlyTakes, alpha: Math.round(alpha * 1000) / 1000, beta, q05: Math.round(q05 * 10000) / 10000, confirmed: done.length, failures: beta - 2, counterparties: perClient.size, unverified: allDone.length - done.length },
    people: { points: peoplePoints, of: PARTS.people, claims: scoredClaims.length, contacts },
    paying: { points: payingPoints, of: PARTS.paying, onTime, posted: posted.length },
    conduct: { points: conductPoints, upheld: upheld.length, withdrawn: withdrawn.length, cancelled: cancelled.length, unpaid: unpaid.length, raises: raises.length, falseVouches: falseVouches.length, falsePoints },
  } };
}
