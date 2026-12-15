// A taken job's changes (Checklist items 14-15): the ask that stands, and every change asked, agreed, declined or taken back, with what it
// changed from. The two sides only, in the WHERE; the invoice reads the agreed ones for its record of what moved.
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import type { Actor } from "@/core/session";

export type JobChange = {
  id: string; state: "proposed" | "agreed" | "declined" | "withdrawn"; at: Date; decidedAt: Date | null; mine: boolean; by: string | null; note: string | null;
  /** each term the ask changes, from and to, in words */ lines: { term: "price" | "deadline" | "checklist"; from: string; to: string }[];
  criteria: string[] | null;
};
type Before = { price?: string; deadline?: string | null; criteria?: string[] };

const day = (iso: string | null | undefined) => (iso ? new Date(iso).toISOString().slice(0, 10) : "none");
function linesOf(r: { price: string | null; deadline: Date | null; criteria: unknown; before: unknown }, currency: string): JobChange["lines"] {
  const b = (r.before ?? {}) as Before, out: JobChange["lines"] = [];
  if (r.price !== null) out.push({ term: "price", from: fmt(b.price ?? "0", currency), to: fmt(r.price, currency) });
  if (r.deadline) out.push({ term: "deadline", from: day(b.deadline), to: day(r.deadline.toISOString()) });
  if (Array.isArray(r.criteria)) out.push({ term: "checklist", from: `${b.criteria?.length ?? 0} item${b.criteria?.length === 1 ? "" : "s"}`, to: `${r.criteria.length} item${r.criteria.length === 1 ? "" : "s"}` });
  return out;
}

/** Every change on one job, newest first, for one of its two sides; null for anyone else. */
export async function jobChangesOf(jobId: string, actor: Actor | null): Promise<JobChange[] | null> {
  const co = actor?.companyId;
  if (!co) return null;
  const rows = await db().selectFrom("job_changes as c").innerJoin("jobs as j", "j.id", "c.job_id").leftJoin("companies as b", "b.id", "c.by_company_id")
    .select(["c.id", "c.state", "c.created_at", "c.decided_at", "c.by_company_id", "c.note", "c.price", "c.deadline", "c.criteria", "c.before", "j.currency", "b.name as by"])
    .where("c.job_id", "=", jobId).where((eb) => eb.or([eb("j.company_id", "=", co), eb("j.holder_company_id", "=", co)]))
    .orderBy("c.created_at", "desc").limit(30).execute();
  return rows.map((r) => ({ id: r.id, state: r.state as JobChange["state"], at: r.created_at, decidedAt: r.decided_at, mine: r.by_company_id === co, by: r.by, note: r.note,
    lines: linesOf(r, r.currency), criteria: Array.isArray(r.criteria) ? (r.criteria as string[]) : null }));
}

/** The changes both sides agreed on one job, oldest first: the invoice's record of what moved (item 15). The invoice page has checked the
 *  reader is one of its two companies before it asks. */
export async function agreedChangesOf(jobId: string): Promise<{ at: Date; lines: JobChange["lines"] }[]> {
  const rows = await db().selectFrom("job_changes as c").innerJoin("jobs as j", "j.id", "c.job_id").select(["c.decided_at", "c.created_at", "c.price", "c.deadline", "c.criteria", "c.before", "j.currency"])
    .where("c.job_id", "=", jobId).where("c.state", "=", "agreed").orderBy("c.decided_at").execute();
  return rows.map((r) => ({ at: r.decided_at ?? r.created_at, lines: linesOf(r, r.currency) }));
}
