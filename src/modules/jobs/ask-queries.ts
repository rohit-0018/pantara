// A company's standing ask to take a job (Take-Rate §5.2; 0082): an offer at the posted terms, waiting on the poster.
import { db } from "@/core/db/client";

export async function myAskOn(jobId: string, companyId: string | null | undefined): Promise<string | null> {
  if (!companyId) return null;
  const r = await db().selectFrom("counter_offers").select("id").where("job_id", "=", jobId).where("by_company_id", "=", companyId).where("state", "=", "proposed")
    .where("price", "is", null).where("deadline", "is", null).executeTakeFirst();
  return r?.id ?? null;
}
