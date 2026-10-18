// The score, 0–100, from the record and nothing else (design/04 §The score; SPEC §A company record · 2, 3, U6).
// Vouches never enter it: this file never reads the vouches table, and a test greps for that.
import { sql, type Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { betaQuantile } from "@/core/stats";
import { realJob } from "@/modules/jobs/queries";
import { countedLicences } from "@/core/trust";

export type Components = {
  identity: { points: number; emailProven: boolean; identityPassed: boolean; entityPassed: boolean };
  profile: { points: number; grounds: Record<"description" | "location" | "fields" | "licence" | "document" | "personal_profile", boolean> };
  delivery: { points: number; alpha: number; beta: number; q05: number; confirmed: number; failures: number; counterparties: number };
  paying: { points: number; onTime: number; posted: number };
  selfCap: boolean;
  /** Figure 5: where the score could sit with 90% confidence; narrows as confirmed work grows. The score itself is the cautious end. */
  band?: { lo: number; hi: number };
  /** The rules this was counted under (SCORE_RULES); missing on rows counted before rules were versioned, which is rules 1. */
  rules?: number;
  /** On a history row written because the rules changed, not because of anything the company or its work did: the change, in words (27 R-3). */
  recomputed?: string;
};

/** The scoring rules now in force. Raised whenever a rule changes what counts, with a sentence in RULE_CHANGES, so the first count under
 *  the new rules is written as its own history row and never credited to (or blamed on) the event that happened to set it off (27 R-3). */
export const SCORE_RULES = 2;
export const RULE_CHANGES: Record<number, string> = { 2: "a demonstration company's confirmation no longer counts" }; // 26 C-3

const Q05_PRIOR = betaQuantile(0.05, 2, 2);

/** The score split by who stands behind each point, the one split every screen prints (26 C-8: the record said "34 said about themselves"
 *  counting the confirmed email and the staff's identity check, the credential said 15): `checked` is the email code and the identity checks,
 *  which other people verified; `said` is the record's own facts; the two together count to 50 at most, checks first. */
export function scoreSplit(c: Pick<Components, "identity" | "profile"> & Partial<Pick<Components, "delivery" | "paying">>) {
  const idp = c.identity?.points ?? 0, prp = c.profile?.points ?? 0;
  const checked = Math.min(50, idp); const said = Math.min(50, idp + prp) - checked;
  return { checked, said, delivery: c.delivery?.points ?? 0, paying: c.paying?.points ?? 0, supplied: idp + prp };
}

export async function computeScore(q: Kysely<DB>, companyId: string, rules = SCORE_RULES): Promise<{ score: number; components: Components }> {
  const co = await q.selectFrom("companies").select(["kind", "description", "location", "personal_profile_attached", "demo"]).where("id", "=", companyId).executeTakeFirstOrThrow();
  const owners = await q.selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select(["persons.id", "persons.verified_at", "persons.bio"]).where("memberships.company_id", "=", companyId).where("memberships.removed_at", "is", null).execute();
  const checks = await q.selectFrom("identity_checks").select(["kind", "person_id", "company_id"]).where("state", "=", "passed")
    .where((eb) => eb.or([eb("company_id", "=", companyId), ...(owners.length ? [eb("person_id", "in", owners.map((o) => o.id))] : [])])).execute();
  const emailProven = owners.some((o) => o.verified_at !== null);
  const identityPassed = checks.some((c) => c.kind === "person");
  const entityPassed = checks.some((c) => c.kind === "entity" && c.company_id === companyId);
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
  const done = await q.selectFrom("jobs").select(["company_id", "confirmed_at"]).where("holder_company_id", "=", companyId).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false)
    .$if(!co.demo, (x) => x.where(realJob)).orderBy("confirmed_at").execute();
  const perCounterparty = new Map<string, number>();
  let alpha = 2;
  for (const j of done) { const k = (perCounterparty.get(j.company_id) ?? 0) + 1; perCounterparty.set(j.company_id, k); alpha += 1 / k; }
  const failures = await q.selectFrom("events").select(sql<number>`count(*)`.as("n"))
    .where((eb) => eb.or([
      eb.and([eb("name", "=", "job.handed_back"), sql<boolean>`(data->>'holderCompanyId') = ${companyId}`, sql<boolean>`coalesce((data->>'beforeDelivery')::boolean, false) = false`]),
      eb.and([eb("name", "=", "dispute.decided"), sql<boolean>`(data->>'decision') = 'refund'`, sql<boolean>`exists (select 1 from jobs j where j.id = events.subject_id and j.holder_company_id = ${companyId})`]),
    ])).executeTakeFirst();
  const beta = 2 + Number(failures?.n ?? 0);
  const q05 = betaQuantile(0.05, alpha, beta);
  const deliveryPoints = Math.round(50 * Math.max(0, (q05 - Q05_PRIOR) / (1 - Q05_PRIOR)));
  const q95 = betaQuantile(0.95, alpha, beta);
  const deliveryHigh = Math.round(50 * Math.max(0, (q95 - Q05_PRIOR) / (1 - Q05_PRIOR)));

  // paying: holds this company funded and that released within 3 days of confirmation, over confirmed jobs it posted; min 3
  const posted = await q.selectFrom("jobs").leftJoin("holds", "holds.job_id", "jobs.id").select(["jobs.id", "jobs.confirmed_at", "holds.state as hold_state", "holds.released_at", "holds.held_at"]).where("jobs.company_id", "=", companyId).where("jobs.state", "in", ["confirmed", "paid"])
    .where("jobs.decided_by_operator", "=", false).$if(!co.demo, (x) => x.where(realJob)).execute(); // money an operator ordered released is not the poster paying on time
  const onTime = posted.filter((p) => p.hold_state && ["released", "split"].includes(p.hold_state) && p.held_at && p.confirmed_at && p.released_at && new Date(p.released_at).getTime() - new Date(p.confirmed_at).getTime() <= 3 * 86400_000).length;
  const payingPoints = posted.length >= 3 ? Math.round(25 * onTime / posted.length) : 0;

  const selfSupplied = identityPoints + profilePoints;
  const selfCap = selfSupplied > 50;
  const score = Math.min(100, Math.min(50, selfSupplied) + deliveryPoints + payingPoints);
  const band = { lo: score, hi: Math.min(100, Math.min(50, selfSupplied) + deliveryHigh + payingPoints) };
  return { score, components: {
    band,
    identity: { points: identityPoints, emailProven, identityPassed, entityPassed },
    profile: { points: profilePoints, grounds },
    delivery: { points: deliveryPoints, alpha: Math.round(alpha * 1000) / 1000, beta, q05: Math.round(q05 * 10000) / 10000, confirmed: done.length, failures: beta - 2, counterparties: perCounterparty.size },
    paying: { points: payingPoints, onTime, posted: posted.length }, selfCap, rules,
  } };
}
