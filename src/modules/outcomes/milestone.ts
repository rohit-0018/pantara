// A finished milestone (Checklist Part 5 item 74): a plan whose work is all done. Pure: the rows a plan keeps, the states of the jobs posted
// from it and the rows Pantara AI made. An optional row never holds it up; a plan with nothing in it is not a milestone.
export type MilestoneRow = { seq: number; title?: string; by?: string; ai?: unknown; postedJobId?: string | null; doneAt?: string | null; optional?: boolean };
const DONE = new Set(["confirmed", "paid"]);

export function milestoneOf(rows: MilestoneRow[], jobStates: Map<string, string>, made: Set<number>): { done: number; all: number; finished: boolean } {
  const live = rows.filter((r) => !r.optional);
  const isDone = (r: MilestoneRow) => (r.postedJobId ? DONE.has(jobStates.get(r.postedJobId) ?? "") : r.by === "ai" && r.ai ? made.has(r.seq) : r.by === "you" ? !!r.doneAt : false);
  const done = live.filter(isDone).length;
  return { done, all: live.length, finished: live.length > 0 && done === live.length };
}
