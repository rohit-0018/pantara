// The readiness check at the moment a job would reach a person (Checklist 52): a worker approved, an offer accepted, an invitation taken.
// It holds back a job posted from Pantara AI's suggestions (one with confirmed terms, core/job-terms) until it is ready; the owner's own
// approval may still choose to pay outside Pantara. A job written on the job form is the owner's own words, shown its readiness, not held.
import type { Kysely } from "kysely";
import type { DB } from "@/core/db/types";
import { judge, notReadyWords, readyFactsOfJob, type Readiness, type Stage } from "@/core/readiness";

/** The readiness of a posted job at a stage, or null for no such job. */
export async function readinessOfJob(q: Kysely<DB>, jobId: string, stage: Stage, by: "owner" | "ai" = "owner"): Promise<Readiness | null> {
  const f = await readyFactsOfJob(q, jobId);
  return f ? judge(f, stage, by === "owner" ? { outside: "allowed" } : {}) : null;
}

/** Why the job may not reach a person yet, in words, or null when it may (or when it was not posted from confirmed terms). */
export async function notReadyWhy(q: Kysely<DB>, jobId: string, by: "owner" | "ai" = "owner"): Promise<string | null> {
  const confirmed = await q.selectFrom("terms_confirmations").select("id").where("job_id", "=", jobId).limit(1).executeTakeFirst();
  if (!confirmed && by === "owner") return null;
  const r = await readinessOfJob(q, jobId, "start", by);
  return r && !r.ready ? `${notReadyWords(r)} Fix it on the job page; it stays with you until then.` : null;
}
