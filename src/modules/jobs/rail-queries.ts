// The count on the rail's My Work tile, as the prototype draws it: jobs your company has in hand that are not finished.
import { sql } from "kysely";
import { db } from "@/core/db/client";

/** What a company has done with jobs, for the places that open one after another (search/unlock): a job of its own, posted or taken,
 *  in any state; one that money moved on (taken, so held or paid); one confirmed. One read over its jobs. */
export async function jobSteps(companyId: string): Promise<{ job: boolean; moving: boolean; confirmed: boolean }> {
  const r = await db().selectFrom("jobs")
    .select([
      sql<boolean>`count(*) > 0`.as("job"),
      sql<boolean>`coalesce(bool_or(state in ('accepted', 'delivered', 'disputed', 'confirmed', 'paid')), false)`.as("moving"),
      sql<boolean>`coalesce(bool_or(state in ('confirmed', 'paid')), false)`.as("confirmed"),
    ])
    .where((eb) => eb.or([eb("holder_company_id", "=", companyId), eb("company_id", "=", companyId)]))
    .executeTakeFirst();
  return { job: !!r?.job, moving: !!r?.moving, confirmed: !!r?.confirmed };
}

export async function workInHand(companyId: string): Promise<number> {
  const r = await db().selectFrom("jobs").select(sql<number>`count(*)`.as("n"))
    .where((eb) => eb.or([eb("holder_company_id", "=", companyId), eb("company_id", "=", companyId)]))
    .where("state", "in", ["accepted", "delivered", "disputed"]).executeTakeFirst();
  return Number(r?.n ?? 0);
}
