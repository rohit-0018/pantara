// The recipient's contact rule, shared by messages and by direct job offers (SPEC §Messages · 6, 7, U1; 24 A-4)
import type { Tx } from "@/core/db/client";

export type Rule = "anyone" | "worked_with" | "nobody";
const STRICT: Record<Rule, number> = { anyone: 0, worked_with: 1, nobody: 2 };

/** The recipient company's rule is the strictest among its owners; `worked_with` is a query over confirmed jobs (SPEC §Messages · 6, 7, U1). */
export async function mayWrite(tx: Tx, fromCompanyId: string, toCompanyId: string): Promise<{ ok: true } | { ok: false; rule: Rule }> {
  const owners = await tx.selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id").select("persons.contact_rule").where("memberships.company_id", "=", toCompanyId).where("memberships.removed_at", "is", null).where("memberships.role", "=", "owner").execute();
  const rule = owners.map((o) => o.contact_rule as Rule).sort((a, b) => STRICT[b] - STRICT[a])[0] ?? "anyone";
  if (rule === "anyone") return { ok: true };
  if (rule === "nobody") return { ok: false, rule };
  const worked = await tx.selectFrom("jobs").select("id").where("state", "in", ["confirmed", "paid"])
    .where((eb) => eb.or([eb.and([eb("company_id", "=", fromCompanyId), eb("holder_company_id", "=", toCompanyId)]), eb.and([eb("company_id", "=", toCompanyId), eb("holder_company_id", "=", fromCompanyId)])])).executeTakeFirst();
  return worked ? { ok: true } : { ok: false, rule };
}

/** The refusal a direct offer gets under the recipient's rule: messages.toJob, jobs.post with a named company, jobs.invite. */
export function offerRefusal(name: string, rule: Rule, where = ""): string {
  return rule === "nobody" ? `${name} takes messages from nobody right now, so a job cannot be offered to them${where}.` : `${name} takes messages only from companies they have worked with, so a job cannot be offered to them${where}.`;
}

/** Why a request's free-text note was left off under the recipient's rule (27 S-9): the request still arrives, the words do not. */
export function noteWhy(rule: Rule, name = "they"): string {
  return rule === "nobody" ? `${name} take messages from nobody right now` : `${name} take messages only from companies they have worked with`;
}
