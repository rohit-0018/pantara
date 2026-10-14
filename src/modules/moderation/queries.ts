import { db } from "@/core/db/client";
/** What a company reported and appealed, with where each has got to (SPEC §A company record · 10, 11). */
export async function myCases(companyId: string) {
  const [reports, appeals] = await Promise.all([
    // reports you made, and decisions against you (a company report, or one of your posts); only the latter are appealable
    db().selectFrom("reports").select(["id", "kind", "reason", "state", "decision", "decision_reason", "created_at", "decided_at", "by_company_id", "subject_company_id"])
      .where((eb) => eb.or([eb("by_company_id", "=", companyId), eb.and([eb("subject_company_id", "=", companyId), eb("decision", "=", "upheld")])]))
      .orderBy("created_at", "desc").limit(50).execute().then((rows) => rows.map((r) => ({ ...r, against: r.subject_company_id === companyId && r.by_company_id !== companyId }))),
    db().selectFrom("appeals").select(["id", "about", "state", "decision", "decision_reason", "created_at", "decided_at", "report_id"]).where("company_id", "=", companyId).orderBy("created_at", "desc").limit(50).execute(),
  ]);
  return { reports, appeals };
}
