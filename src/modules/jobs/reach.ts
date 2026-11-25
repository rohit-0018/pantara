// Whether a job can be reached and still taken. The visibility rule (queries.ts · visibleTo) for acts that load a job by id: outside a
// society's room, or outside a direct offer, the address stays unknown, so the act says "No such job". And the deadline rule the
// accept gate, the market and the job page share.
import { sql } from "kysely";
import type { Tx } from "@/core/db/client";
import { raiseInPlanSql } from "@/core/trust";

/** An open job past its deadline is over, whether or not the hourly expiry has run yet (C.md C17: one was taken 70 s after it). */
export const pastDeadline = (deadline: Date | null | undefined, now = new Date()) => !!deadline && new Date(deadline).getTime() <= now.getTime();
export const PAST_DEADLINE = "Its deadline has passed, so it can no longer be taken. The poster can re-post it with a new deadline.";

export type Reachable = { id: string; visibility: string; society_id: string | null; direct: boolean; company_id: string; holder_company_id: string | null; field_id: string };

export async function canReach(tx: Tx, companyId: string, job: Reachable): Promise<boolean> {
  if (job.company_id === companyId || job.holder_company_id === companyId) return true;
  if (job.visibility === "society") {
    const inRoom = job.society_id ? await tx.selectFrom("society_members").select("society_id").where("society_id", "=", job.society_id).where("company_id", "=", companyId).where("left_at", "is", null).executeTakeFirst() : null;
    if (!inRoom) return false;
  }
  // a raise is read only by a company with a passed investor check that has not lapsed (visibleTo; Pantara-Capital-Tab.pdf; 0090)
  if (job.field_id === "CP" && !(await tx.selectFrom("identity_checks").select("id").where("kind", "=", "investor").where("state", "=", "passed").where("company_id", "=", companyId)
    .where((eb) => eb.or([eb("expires_at", "is", null), eb("expires_at", ">", sql<Date>`now()`)])).executeTakeFirst())) return false;
  // and within its investor plan (Capital Tab "two plans"; 0091)
  if (job.field_id === "CP" && !(await tx.selectNoFrom(raiseInPlanSql(companyId, sql`(select rj.price from jobs rj where rj.id = ${job.id})`).as("ok")).executeTakeFirst())?.ok) return false;
  if (job.direct) return !!(await offeredTo(tx, job.id, companyId));
  return true;
}

/** The invitation still open to this company on a job, if there is one. */
export async function offeredTo(tx: Tx, jobId: string, companyId: string) {
  return tx.selectFrom("job_invitations").select(["id", "state"]).where("job_id", "=", jobId).where("company_id", "=", companyId).where("state", "in", ["sent", "accepted"]).executeTakeFirst();
}
