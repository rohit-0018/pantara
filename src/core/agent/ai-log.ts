// Pantara AI's action log (Checklist Part 5 items 62, 64): every action it takes is an event in the one event log, `ai.acted`, with what it
// did in a line, what allowed it (a Rule and its words, the owner's yes and who gave it, or its own draft only the company sees) and, where
// one exists, the undo: the act and input that take it back. An undo is `ai.undone` beside it. Activity, the project page's log and the
// briefs read these same rows, so every count agrees. Written by core only, in the caller's transaction.
import { sql } from "kysely";
import type { Tx } from "../db/client";
import { writeEvent } from "../events";

export const AI_ACTED = "ai.acted";
export const AI_UNDONE = "ai.undone";
export const AI_WATCHED = "ai.watched";

export type Allowed =
  | { by: "yes"; personId: string }
  | { by: "rule"; rule: string; ruleId?: string | null }
  | { by: "own"; why?: string };
export type Undo = { act: string; inputs: Record<string, unknown>[] };
export type AiAction = { companyId: string; projectId?: string | null; act: string; says: string; allowed: Allowed; undo?: Undo | null; proposalId?: string | null; href?: string | null };

/** Write one action. Pantara AI is the actor: the company it acted for, and no person. */
export async function logAiAction(t: Tx, a: AiAction): Promise<string> {
  const ev = await writeEvent(t, { personId: null as unknown as string, companyId: a.companyId }, {
    name: AI_ACTED, subjectType: a.projectId ? "project" : "company", subjectId: a.projectId ?? a.companyId,
    data: { act: a.act, says: a.says.slice(0, 300), allowed: a.allowed, undo: a.undo ?? null, proposalId: a.proposalId ?? null, href: a.href ?? null },
  }, null, null);
  return ev.id;
}

const REASON = "Undone from Pantara AI's log.";
/** Acts whose taking back is the same input to another act. */
const PAIRS: Record<string, string> = {
  "directory.shortlist": "directory.unshortlist", "jobs.saveJob": "jobs.unsaveJob", "feed.like": "feed.unlike", "feed.follow": "feed.unfollow",
  "records.pinJob": "records.unpinJob", "records.hideJob": "records.unhideJob", "studio.shareWork": "studio.unshareWork", "seo.shareRun": "seo.unshareRun",
};
/** Every act an undo may run, so a test holds each one to a real act. */
export const UNDO_ACTS = [...new Set([...Object.values(PAIRS), "jobs.withdraw", "studio.deletePlan", "jobs.cancel"])];
type Shows = { jobId?: string; code?: string; planId?: string; jobs?: { jobId?: string }[] } | undefined;

/** How an action is taken back, from its input and what it showed, or null where it cannot be (a message sent, a job taken). Pure. */
export function undoOf(act: string, input: Record<string, unknown>, shows: unknown): Undo | null {
  const s = shows as Shows;
  if (PAIRS[act]) return { act: PAIRS[act]!, inputs: [Object.fromEntries(Object.entries(input).filter(([k]) => !k.startsWith("__")))] };
  if ((act === "jobs.post" || act === "studio.postRuleWork" || act === "jobs.postFromTemplate") && s?.jobId) return { act: "jobs.withdraw", inputs: [{ jobId: s.jobId, reason: REASON }] };
  if (act === "studio.postPlan" && Array.isArray(s?.jobs)) {
    const ids = s!.jobs!.flatMap((j) => (typeof j.jobId === "string" ? [j.jobId] : []));
    return ids.length ? { act: "jobs.withdraw", inputs: ids.map((jobId) => ({ jobId, reason: REASON })) } : null;
  }
  // a plan or piece it made from nothing is taken back by deleting it: the undo is the owner's own press, so nothing is lost unasked
  if ((act === "studio.makePiece" || act === "studio.planFromDeals" || act === "studio.savePlan") && typeof s?.planId === "string" && !input.planId) return { act: "studio.deletePlan", inputs: [{ planId: s.planId }] };
  return null;
}

/** Whether this action was undone already, read in the undo's own transaction after its lock. */
export async function undoneAlready(t: Tx, actionId: string): Promise<boolean> {
  return !!(await t.selectFrom("events").select("id").where("name", "=", AI_UNDONE).where(sql<string>`data->>'actionId'`, "=", actionId).executeTakeFirst());
}
