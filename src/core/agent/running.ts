// Studio turns that outlive the tab (design/31 G8): a turn no longer stops when the browser closes or reloads; it runs to its end and its
// answer is kept, and only the member's Stop (POST /api/studio/turn/stop) ends it early. Held in this process: the web service runs one
// instance (render.yaml); with more, Stop would need the turn's instance or a row to poll, and a reload on another instance would not see
// it as running.
export type RunEvent = { event: string; data: unknown };
type Run = { personId: string; ac: AbortController; since: number; /** what the turn has sent so far, for a tab that comes back */ events: RunEvent[]; listeners: Set<(e: RunEvent | null) => void> };
/** Events kept a turn: a long answer streams a few thousand deltas. */
const KEEP = 20_000;
// on globalThis as in core/events.ts: the turn route writes it, and the page, resume and Stop are other bundles (live Studio QA 2026-12-03)
const runs: Map<string, Run> = ((globalThis as unknown as { __pantaraRuns?: Map<string, Run> }).__pantaraRuns ??= new Map());

/** Start a turn of a conversation; the signal fires only on Stop. One turn a conversation: a new one stops the one still running. */
export function startRun(threadId: string, personId: string): AbortSignal {
  runs.get(threadId)?.ac.abort();
  const run: Run = { personId, ac: new AbortController(), since: Date.now(), events: [], listeners: new Set() };
  runs.set(threadId, run);
  return run.ac.signal;
}

/** The turn finished (answered, refused, failed or stopped). Only the run that started it clears it. */
export function endRun(threadId: string, signal: AbortSignal) {
  const r = runs.get(threadId);
  if (r?.ac.signal !== signal) return;
  runs.delete(threadId);
  for (const l of r.listeners) l(null);
}

/** What the turn sends, kept for a tab that comes back and passed to those already following it. */
export function recordEvent(threadId: string, signal: AbortSignal, e: RunEvent) {
  const r = runs.get(threadId);
  if (r?.ac.signal !== signal) return;
  if (r.events.length < KEEP) r.events.push(e);
  for (const l of r.listeners) l(e);
}

/** Follow a running turn from its start: what it already sent, then each new event, then null at its end. Null when none runs or it is
 *  another person's. Returns the way to stop following. */
export function followRun(threadId: string, personId: string, on: (e: RunEvent | null) => void): (() => void) | null {
  const r = runs.get(threadId);
  if (!r || r.personId !== personId) return null;
  for (const e of r.events) on(e);
  r.listeners.add(on);
  return () => { r.listeners.delete(on); };
}

/** The member's Stop: only their own conversation's turn. */
export function stopRun(threadId: string, personId: string): boolean {
  const r = runs.get(threadId);
  if (!r || r.personId !== personId) return false;
  r.ac.abort();
  runs.delete(threadId);
  for (const l of r.listeners) l(null);
  return true;
}

/** Whether a turn of this conversation is still being answered (for a conversation reopened while it runs). */
export const isRunning = (threadId: string) => runs.has(threadId);
