import { db } from "@/core/db/client";
/** What a company reported and appealed, with where each has got to (SPEC §A company record · 10, 11). */
export async function myCases(companyId: string) {
  const [reports, appeals] = await Promise.all([
    db().selectFrom("reports").select(["id", "kind", "reason", "state", "decision", "decision_reason", "created_at", "decided_at"]).where("by_company_id", "=", companyId).orderBy("created_at", "desc").limit(50).execute(),
    db().selectFrom("appeals").select(["id", "about", "state", "decision", "decision_reason", "created_at", "decided_at", "report_id"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(50).execute(),
  ]);
  return { reports, appeals };
}
