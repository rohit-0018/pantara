// Studio turns that outlive the tab (design/31 G8): a turn no longer stops when the browser closes or reloads; it runs to its end and its
// answer is kept, and only the member's Stop (POST /api/studio/turn/stop) ends it early. Held in this process: the web service runs one
// instance (render.yaml); with more, Stop would need the turn's instance or a row to poll, and a reload on another instance would not see
// it as running.
type Run = { personId: string; ac: AbortController; since: number };
const runs = new Map<string, Run>();

/** Start a turn of a conversation; the signal fires only on Stop. One turn a conversation: a new one stops the one still running. */
export function startRun(threadId: string, personId: string): AbortSignal {
  runs.get(threadId)?.ac.abort();
  const run = { personId, ac: new AbortController(), since: Date.now() };
  runs.set(threadId, run);
  return run.ac.signal;
}

/** The turn finished (answered, refused, failed or stopped). Only the run that started it clears it. */
export function endRun(threadId: string, signal: AbortSignal) {
  if (runs.get(threadId)?.ac.signal === signal) runs.delete(threadId);
}

/** The member's Stop: only their own conversation's turn. */
export function stopRun(threadId: string, personId: string): boolean {
  const r = runs.get(threadId);
  if (!r || r.personId !== personId) return false;
  r.ac.abort();
  runs.delete(threadId);
  return true;
}

/** Whether a turn of this conversation is still being answered (for a conversation reopened while it runs). */
export const isRunning = (threadId: string) => runs.has(threadId);
