// The run over the map, previewed (Kirill, 2026-11-22: "Pantara AI first" or "Only what I pick"). There is no plan-wide run behind it
// yet, so nothing is made or charged: progress is simulated on the bricks Pantara AI could make, two at a time, earliest step first.
import { depthsOf, type MapNode } from "./map";

export type RunMode = "ai" | "pick";
export type RunState = { phase: "idle" | "running" | "done"; queue: string[]; active: string[]; progress: Record<string, number>; finished: string[] };

export const RUN_MS = 2800;
export const AT_ONCE = 2;
export const IDLE: RunState = { phase: "idle", queue: [], active: [], progress: {}, finished: [] };

/** A brick Pantara AI could still make: its own, not made and not being made. */
export const aiAble = (n: MapNode) => !!n.ai && n.ai.state !== "done" && n.ai.state !== "running";

/** What a run would make, earliest step first: every brick Pantara AI could make, or only the picked ones among them. */
export function runList(nodes: MapNode[], mode: RunMode, picked: ReadonlySet<string>): string[] {
  const depth = depthsOf(nodes);
  return nodes.filter((n) => aiAble(n) && (mode === "ai" || picked.has(n.id)))
    .map((n, i) => ({ id: n.id, d: depth.get(n.id) ?? 0, i })).sort((a, b) => a.d - b.d || a.i - b.i).map((x) => x.id);
}

export function startRun(ids: string[]): RunState {
  if (!ids.length) return IDLE;
  return { phase: "running", queue: ids.slice(AT_ONCE), active: ids.slice(0, AT_ONCE), progress: Object.fromEntries(ids.map((id) => [id, 0])), finished: [] };
}

/** Moves the run on by `dt` ms: each brick being made fills over `ms`; a full one is finished and the next in the queue starts. */
export function tick(s: RunState, dt: number, ms = RUN_MS): { state: RunState; justFinished: string[] } {
  if (s.phase !== "running") return { state: s, justFinished: [] };
  const progress = { ...s.progress };
  const justFinished: string[] = [];
  for (const id of s.active) {
    progress[id] = Math.min(1, (progress[id] ?? 0) + dt / ms);
    if (progress[id] >= 1) justFinished.push(id);
  }
  const queue = [...s.queue];
  const active = s.active.filter((id) => !justFinished.includes(id));
  while (active.length < AT_ONCE && queue.length) active.push(queue.shift()!);
  const finished = [...s.finished, ...justFinished];
  return { state: { phase: active.length ? "running" : "done", queue, active, progress, finished }, justFinished };
}

/** The whole run's share done, 0 to 1. */
export function overall(s: RunState): number {
  const ids = Object.keys(s.progress);
  return ids.length ? ids.reduce((t, id) => t + s.progress[id]!, 0) / ids.length : 0;
}
