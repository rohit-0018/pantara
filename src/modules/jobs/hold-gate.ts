// Why a company may not hold a job, judged at the moment the job would change hands (SPEC §A job · 9, U1).
// takeJob asks `may(actor, "job.accept")` for the acting member; this asks the same questions about another company:
// the one a hand-on would give the job to, or the one whose counter-offer the poster is accepting.
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { trustOf } from "@/core/trust";

export type HoldJob = { company_id: string; field_id: string; requires_licence_kind: string | null };

/** The name of the company on the other side of a job that this person is also a current owner or manager of, or null. One person never acts
 *  on both sides of the same job: posting, taking and confirming it alone would give one side a delivery and the other a paying record (27 S-4). */
export async function otherSideOf(q: Kysely<DB>, personId: string | null, otherCompanyId: string | null): Promise<string | null> {
  if (!personId || !otherCompanyId) return null;
  const m = await q.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select("c.name").where("m.person_id", "=", personId).where("m.company_id", "=", otherCompanyId)
    .where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"]).executeTakeFirst();
  return m?.name ?? null;
}
/** The refusal when a person would take a job their other company posted. */
export const bothSidesWords = (poster: string) => `You also run ${poster}, which posted this job. One person cannot act on both sides of the same job, so another company has to take it.`;

/** Null when the company may hold the job; otherwise the sentence that says why not. `personId` names the member who would hold it; without one, any owner or manager with a passed check will do. */
export async function whyCannotHold(q: Kysely<DB>, who: { companyId: string; personId: string | null }, job: HoldJob): Promise<string | null> {
  if (who.companyId === job.company_id) return "The company that posted a job cannot hold it too.";
  const co = await q.selectFrom("companies").select(["name", "state", "state_reason"]).where("id", "=", who.companyId).executeTakeFirst();
  if (!co) return "No such company.";
  if (co.state !== "active") return `${co.name} is ${co.state}${co.state_reason ? `: ${co.state_reason}` : ""}. It can hold work again when an operator lifts that.`;
  const posterSide = await otherSideOf(q, who.personId, job.company_id); // the member who would hold it also runs the posting company (27 S-4)
  if (posterSide) return `The person taking it for ${co.name} also runs ${posterSide}, which posted this job. One person cannot act on both sides of the same job.`;
  const trust = await trustOf(q, who.personId, who.companyId);
  let identity = trust.identityPassed;
  if (!who.personId) {
    const passed = await q.selectFrom("memberships as m").innerJoin("identity_checks as c", "c.person_id", "m.person_id").select("m.person_id")
      .where("m.company_id", "=", who.companyId).where("m.removed_at", "is", null).where("m.role", "in", ["owner", "manager"]).where("c.kind", "=", "person").where("c.state", "=", "passed").executeTakeFirst();
    identity = !!passed;
  }
  if (!identity) return `${co.name} has nobody with a passed identity check; work cannot be held until somebody there passes one.`;
  if (job.field_id === "CP" && !trust.investorPassed) return `${co.name} needs a passed investor check for a capital job.`;
  if (job.requires_licence_kind && !trust.licences.includes(job.requires_licence_kind)) return `${co.name} needs a confirmed ${job.requires_licence_kind} licence.`;
  return null;
}
