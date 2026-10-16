// The count on the rail's My Work tile, as the prototype draws it: jobs your company has in hand that are not finished.
import { sql } from "kysely";
import { db } from "@/core/db/client";

export async function workInHand(companyId: string): Promise<number> {
  const r = await db().selectFrom("jobs").select(sql<number>`count(*)`.as("n"))
    .where((eb) => eb.or([eb("holder_company_id", "=", companyId), eb("company_id", "=", companyId)]))
    .where("state", "in", ["accepted", "delivered", "disputed"]).executeTakeFirst();
  return Number(r?.n ?? 0);
}
