"use client";
import { useEffect, useReducer, useState } from "react";
import type { WorkLive } from "@/modules/studio/ai-queries";
import { workLiveAction } from "@/app/_actions/studio-ai";

const POLL_MS = 4000;
const LIVE_POLL_MS = 2000;
const FALLBACK_S = 60;
/** Opens a piece in the panel beside the chat; `auto` when it started on its own, not from a press. */
export const OPEN_WORK = "pantara:open-work";
export type OpenWork = { workId: string; auto: boolean; /** at its newest version */ newest?: boolean };

// the pieces the chat follows, shared so the live line under the thread counts what the cards already know instead of asking again
const board = new Map<string, WorkLive>();
const subs = new Set<() => void>();
const publish = (w: WorkLive) => { board.set(w.id, w); subs.forEach((f) => f()); };
// QA 17 Dec P146-12: a piece shown twice on a page (its brick and the Made strip) is asked for once
const asking = new Map<string, Promise<WorkLive | null>>();
export function askWork(id: string, full: boolean): Promise<WorkLive | null> {
  const k = `${id}:${full}`;
  const had = asking.get(k);
  if (had) return had;
  const p = workLiveAction(id, full).finally(() => asking.delete(k));
  asking.set(k, p);
  return p;
}
/** The latest known state of each piece, redrawn as they change. */
export function useWorkStates(ids: string[]): (WorkLive | undefined)[] {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { subs.add(redraw); return () => { subs.delete(redraw); }; }, []);
  return ids.map((id) => board.get(id));
}

/** A piece followed while it runs, every 4 s with the tab in view; stops when it is done, failed, gone, or after three misses. */
export function useWorkLive(workId: string, full = false) {
  const [got, setW] = useState<WorkLive | null>(null);
  const [goneId, setGone] = useState<string | null>(null);
  const w = got?.id === workId ? got : null; // another version picked: read it afresh, never show the last one under its id
  const gone = goneId === workId;
  const [now, setNow] = useState(() => Date.now());
  const running = !w || w.state === "running";

  useEffect(() => {
    if (!running || gone) return;
    let live = true; let misses = 0; let busy = false;
    const look = async () => {
      if (document.hidden || busy) return;
      busy = true;
      const r = await askWork(workId, full).catch(() => undefined).finally(() => { busy = false; });
      if (!live) return;
      if (r === undefined) { if (++misses >= 3) setGone(workId); return; }
      misses = 0;
      if (r === null) setGone(workId); else { setW(r); publish(r); }
      setNow(Date.now());
    };
    void look();
    const id = window.setInterval(look, full ? LIVE_POLL_MS : POLL_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    document.addEventListener("visibilitychange", look);
    return () => { live = false; window.clearInterval(id); window.clearInterval(tick); document.removeEventListener("visibilitychange", look); };
  }, [workId, full, running, gone]);

  return { w, gone, now };
}

/** How far a piece is, 0 to 0.95, from the seconds it has run against the usual for its kind; held short of the end until it is really done. */
export function shareOf(startedAt: string, typical: number | null, now: number): number {
  const took = Math.max(0, (now - Date.parse(startedAt)) / 1000);
  return Math.min(0.95, took / (typical ?? FALLBACK_S));
}

export function Progress({ w, now }: { w: WorkLive; now: number }) {
  const took = Math.max(0, (now - Date.parse(w.startedAt)) / 1000);
  const usual = w.typical ?? FALLBACK_S;
  const share = shareOf(w.startedAt, w.typical, now);
  const left = Math.max(0, Math.round(usual - took));
  return (
    <div className="flex items-center gap-3">
      <div role="progressbar" aria-label="How far it is, from past runs" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} className="flex-1 h-1 rounded-full bg-sunk overflow-hidden">
        <span className="block h-full w-full origin-left rounded-full bg-brand transition-transform duration-1000 ease-linear motion-reduce:transition-none" style={{ transform: `scaleX(${share})` }} />
      </div>
      {/* the time left and nothing more (client call 2026-11-26, 17:15: "too much text, look at Claude"); where it came from is in the bar's label */}
      <p className="shrink-0 text-[12px] text-ink-2 tabular-nums" title={w.typical ? "From past runs" : undefined}>{left > 0 ? `About ${left < 60 ? `${left}s` : `${Math.round(left / 60)} min`} left` : took > usual * 3 ? "Taking longer than usual, still running" : "Nearly there"}</p>
    </div>
  );
}
