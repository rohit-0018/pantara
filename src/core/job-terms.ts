// The owner's tick before a job is posted (Checklist 54, design/53): who confirmed which terms, when, and in which version. A Rule that posts
// work by itself carries the tick its owner gave when they switched it on; each job it posts points at that tick. Written by the acts that
// post (studio.postPlan, studio.postRuleWork) and set Rules (projects.setRule, switchRule); read by the job page and the readiness gate.
import type { Kysely } from "kysely";
import type { DB } from "./db/types";
import type { Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { termsVersion, type Terms } from "./readiness";

export { TICK_WORDS, UNTICKED } from "./tick-words";

export type TermsRow = { id: string; kind: "post" | "rule"; jobId: string | null; ruleId: string | null; viaId: string | null; byPersonId: string; byName: string | null; terms: Terms; version: string; at: Date };

export async function recordTerms(tx: Tx, r: { companyId: string; kind: "post" | "rule"; jobId?: string | null; ruleId?: string | null; viaId?: string | null; byPersonId: string; terms: Terms }): Promise<{ id: string; version: string }> {
  const id = uuidv7(), version = termsVersion(r.terms);
  await tx.insertInto("terms_confirmations").values({ id, company_id: r.companyId, kind: r.kind, job_id: r.jobId ?? null, rule_id: r.ruleId ?? null, via_id: r.viaId ?? null, by_person_id: r.byPersonId, terms: JSON.stringify(r.terms), version }).execute();
  return { id, version };
}

const shape = (r: { id: string; kind: string; job_id: string | null; rule_id: string | null; via_id: string | null; by_person_id: string; name: string | null; terms: unknown; version: string; at: Date }): TermsRow =>
  ({ id: r.id, kind: r.kind === "rule" ? "rule" : "post", jobId: r.job_id, ruleId: r.rule_id, viaId: r.via_id, byPersonId: r.by_person_id, byName: r.name, terms: r.terms as Terms, version: r.version, at: r.at });

const cols = ["t.id", "t.kind", "t.job_id", "t.rule_id", "t.via_id", "t.by_person_id", "p.name", "t.terms", "t.version", "t.at"] as const;

/** The confirmation a job was posted under, newest first; null for a job posted without one (the job form, older jobs). */
export async function termsOfJob(q: Kysely<DB>, jobId: string): Promise<TermsRow | null> {
  const r = await q.selectFrom("terms_confirmations as t").innerJoin("persons as p", "p.id", "t.by_person_id").select(cols).where("t.job_id", "=", jobId).orderBy("t.at", "desc").limit(1).executeTakeFirst();
  return r ? shape(r) : null;
}

/** The tick a Rule's owner gave for its work as it reads now: a changed piece of work needs a new tick. */
export async function ruleTick(q: Kysely<DB>, ruleId: string, terms: Terms): Promise<TermsRow | null> {
  const r = await q.selectFrom("terms_confirmations as t").innerJoin("persons as p", "p.id", "t.by_person_id").select(cols).where("t.rule_id", "=", ruleId).where("t.kind", "=", "rule")
    .where("t.version", "=", termsVersion(terms)).orderBy("t.at", "desc").limit(1).executeTakeFirst();
  return r ? shape(r) : null;
}

/** The terms of a Rule's work, as confirmed: its price stays in minor units as text, the deadline as days from posting. */
export function ruleTerms(w: { title: string | null; brief: string | null; criteria: string[]; priceMinor: bigint | null; currency: string; days: number | null }): Terms {
  return { title: w.title ?? "", deliverables: w.brief ?? "", criteria: w.criteria, measures: [], price: (w.priceMinor ?? 0n).toString(), currency: w.currency, deadline: w.days ? `${w.days} days after posting` : null };
}
