import { db } from "@/core/db/client";
import type { Facts, Finding, Proposed } from "./analyse";
export async function scansOf(companyId: string) {
  return (await db().selectFrom("visibility_scans").selectAll().where("company_id", "=", companyId).orderBy("created_at", "desc").limit(10).execute()).map((s) => ({ ...s, findings: s.findings as { facts: Facts; findings: Finding[]; score: number } | null, proposed: (s.proposed_jobs ?? []) as Proposed[] }));
}
