// Jobs past the plan's limit are shown, locked until an upgrade (client checklist 2026-12-14, items 17-23): the Studio limit counts the jobs of a
// project, every plan of it together, and replaces the cut's old habit of leaving the rest out. Worked out on every read, so an upgrade unlocks
// them at once; nothing is stored.
import { sql } from "kysely";
import type { Db, Tx } from "@/core/db/client";
import { planFor, biggerPlan } from "@/core/plans";
import { capWord } from "@/core/plan-shape";

type Row = { seq: number; postedJobId?: string | null; by?: string };

/** Pure: which rows are locked, when `used` of the project's jobs are in its other plans. A posted row is never locked and counts first;
 *  the rest open in the plan's own order until the limit is reached. The owner's own jobs (Checklist 23) are never posted, so they take no place. */
export function lockedSeqs(rows: Row[], max: number, used = 0): Set<number> {
  if (!Number.isFinite(max)) return new Set();
  let left = max - used - rows.filter((r) => r.postedJobId).length;
  const locked = new Set<number>();
  for (const r of rows) {
    if (r.postedJobId || r.by === "you") continue;
    if (left > 0) left--; else locked.add(r.seq);
  }
  return locked;
}

export type Locks = { locked: Set<number>; max: number; plan: string; says: string | null };

/** The plan's locked rows, counting the jobs of every other plan in the same project, and the sentence that says why and how to open them. */
export async function locksOf(q: Db | Tx, companyId: string, p: { id: string; project_id: string | null; rows: unknown }): Promise<Locks> {
  const plan = await planFor(q, companyId);
  const max = plan.caps.studio_jobs;
  const rows = (Array.isArray(p.rows) ? p.rows : []) as Row[];
  if (!Number.isFinite(max) || rows.length === 0) return { locked: new Set(), max, plan: plan.name, says: null };
  const used = p.project_id ? Number((await q.selectFrom("studio_plans").select(sql<number>`coalesce(sum((select count(*) from jsonb_array_elements(rows) e where coalesce(e->>'by', '') <> 'you')), 0)::int`.as("n"))
    .where("project_id", "=", p.project_id).where("company_id", "=", companyId).where("id", "<>", p.id).where((eb) => eb.or([eb("path", "is", null), eb("path", "<>", "piece")])).executeTakeFirst())?.n ?? 0) : 0;
  const locked = lockedSeqs(rows, max, used);
  if (!locked.size) return { locked, max, plan: plan.name, says: null };
  const bigger = await biggerPlan(q, "studio_jobs", max);
  return { locked, max, plan: plan.name, says: `${plan.name} holds ${capWord(max)} jobs a project, so ${locked.size === 1 ? "1 job is" : `${locked.size} jobs are`} locked; ${bigger} on Plans opens ${locked.size === 1 ? "it" : "them"}.` };
}
