import { db } from "@/core/db/client";
import type { Facts, Finding, Proposed } from "./analyse";
export async function scansOf(companyId: string) {
  return (await db().selectFrom("visibility_scans").selectAll().where("company_id", "=", companyId).orderBy("created_at", "desc").limit(10).execute()).map((s) => ({ ...s, findings: s.findings as { facts: Facts; findings: Finding[]; score: number } | null, proposed: (s.proposed_jobs ?? []) as Proposed[] }));
}

/** Each site's newest finished check (a stored score), newest first, at most `n` sites: read in SQL, never from a page of the latest
 *  scans, so a long history or failed runs after a check never hide it (review of #66). Scans with no site are left out. */
export async function latestChecksOf(companyId: string, n = 3) {
  const rows = await db().selectFrom((q) => q.selectFrom("visibility_scans").select(["id", "site", "created_at", "findings", "proposed_jobs"])
    .where("company_id", "=", companyId).where("findings", "is not", null).where("site", "is not", null)
    .distinctOn("site").orderBy("site").orderBy("created_at", "desc").as("x"))
    .selectAll().orderBy("created_at", "desc").limit(n).execute();
  return rows.map((r) => ({ id: r.id, site: r.site!, created_at: r.created_at, findings: r.findings as { facts: Facts; findings: Finding[]; score: number }, proposed: (Array.isArray(r.proposed_jobs) ? r.proposed_jobs : []) as Proposed[] }));
}
