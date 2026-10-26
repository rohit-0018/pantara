// The disputes a company is a side of, for Trust & Safety (pantara1 /trust "Disagreements over delivery", your cases): who raised it,
// against whom, the money held through Pantara, and who decided it. Only the poster and the holder see a row (visibility in WHERE).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { faceSql } from "@/core/faces";

export type DisputeRow = {
  code: string; title: string; state: string; raisedAt: Date; raisedByUs: boolean;
  other: { name: string; handle: string; face: string | null } | null; heldMinor: bigint | null; currency: string;
  decidedAt: Date | null; decision: string | null;
};

export async function disputesOf(companyId: string, limit = 50): Promise<DisputeRow[]> {
  const rows = await db().selectFrom("jobs as j")
    .innerJoin(
      (eb) => eb.selectFrom("events").select(["subject_id", sql<Date>`max(at)`.as("at"), sql<string | null>`(array_agg(actor_company_id order by at desc))[1]`.as("by")])
        .where("subject_type", "=", "job").where("name", "=", "job.disputed").groupBy("subject_id").as("d"),
      (join) => join.onRef("d.subject_id", "=", "j.id"))
    .leftJoin("companies as o", (join) => join.on(sql`o.id = case when j.company_id = ${companyId} then j.holder_company_id else j.company_id end`))
    .select(["j.code", "j.title", "j.state", "j.currency", "d.at as raisedAt", "d.by", "o.name as otherName", "o.handle as otherHandle", faceSql("o.id").as("otherFace"),
      // the hold frozen by the dispute, or the one it was decided from; a job paid outside Pantara has none
      sql<string | null>`(select h.amount::text from holds h where h.job_id = j.id and h.state in ('held', 'frozen', 'released', 'refunded', 'split') order by h.created_at desc limit 1)`.as("held"),
      sql<Date | null>`(select e.at from events e where e.subject_type = 'job' and e.subject_id = j.id and e.name = 'dispute.decided' and e.at >= d.at order by e.at desc limit 1)`.as("decidedAt"),
      sql<string | null>`(select e.data->>'decision' from events e where e.subject_type = 'job' and e.subject_id = j.id and e.name = 'dispute.decided' and e.at >= d.at order by e.at desc limit 1)`.as("decision")])
    .where((eb) => eb.or([eb("j.company_id", "=", companyId), eb("j.holder_company_id", "=", companyId)]))
    .orderBy(sql`(j.state = 'disputed')`, "desc").orderBy("d.at", "desc").limit(limit).execute();
  return rows.map((r) => ({
    code: r.code, title: r.title, state: r.state, raisedAt: r.raisedAt, raisedByUs: r.by === companyId, currency: r.currency,
    other: r.otherName && r.otherHandle ? { name: r.otherName, handle: r.otherHandle, face: r.otherFace } : null,
    heldMinor: r.held === null ? null : BigInt(r.held), decidedAt: r.decidedAt, decision: r.decision,
  }));
}
