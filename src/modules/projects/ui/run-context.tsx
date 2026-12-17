"use client";
// The previewed run, shared by the map (its bar, its nodes) and the side panel (what Pantara AI made). Held in the page only: a reload
// starts again, because nothing was made.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { IDLE, startRun, tick, type RunMode, type RunState } from "../run-preview";

export type Made = { id: string; title: string; href: string | null };
type Run = {
  run: RunState; mode: RunMode; setMode: (m: RunMode) => void; picked: ReadonlySet<string>; togglePick: (id: string) => void;
  start: (ids: string[]) => void; stop: () => void; reset: () => void; notices: Made[]; dismiss: (id: string) => void; made: Made[];
};

const Ctx = createContext<Run | null>(null);

/** The real run's bricks, the moment the owner presses Start (Checklist 34.2: "progress shows as soon as the owner presses Run"): the map draws
 *  them as being made until the server's next read says how they stand. `ids` are map node ids (planId:seq); none takes them back. */
export const RUN_STARTING = "pantara:run-starting";
export const sayStarting = (ids: string[]) => window.dispatchEvent(new CustomEvent(RUN_STARTING, { detail: { ids } }));
/** The share a just-pressed brick's bar starts at: enough to be seen moving before the first read. */
export const STARTING_SHARE = 0.02;
const STEP_MS = 120;

export function RunProvider({ nodes, children }: { nodes: { id: string; title: string; href: string | null }[]; children: React.ReactNode }) {
  const [run, setRun] = useState<RunState>(IDLE);
  const [mode, setModeState] = useState<RunMode>("ai");
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [notices, setNotices] = useState<Made[]>([]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const made = useMemo(() => run.finished.map((id) => byId.get(id)).filter((x): x is Made => !!x), [run.finished, byId]);
  const said = useRef(new Set<string>());

  useEffect(() => {
    if (run.phase !== "running") return;
    const t = setInterval(() => setRun((s) => tick(s, STEP_MS).state), STEP_MS);
    return () => clearInterval(t);
  }, [run.phase]);
  // each brick that finishes says so once, from the state the tick left (never from inside the updater, which may run twice)
  useEffect(() => {
    const fresh = run.finished.filter((id) => !said.current.has(id));
    if (!fresh.length) return;
    for (const id of fresh) said.current.add(id);
    setNotices((n) => [...fresh.map((id) => byId.get(id)).filter((x): x is Made => !!x).reverse(), ...n].slice(0, 4));
  }, [run.finished, byId]);

  const setMode = useCallback((m: RunMode) => { setModeState(m); if (m === "ai") setPicked(new Set()); }, []);
  const togglePick = useCallback((id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const start = useCallback((ids: string[]) => { said.current.clear(); setNotices([]); setRun(startRun(ids)); }, []);
  const stop = useCallback(() => setRun((s) => ({ ...s, phase: "done", queue: [], active: [], progress: Object.fromEntries(Object.entries(s.progress).filter(([id]) => s.finished.includes(id))) })), []);
  const reset = useCallback(() => { said.current.clear(); setNotices([]); setPicked(new Set()); setRun(IDLE); }, []);
  const dismiss = useCallback((id: string) => setNotices((n) => n.filter((x) => x.id !== id)), []);
  const value = useMemo(() => ({ run, mode, setMode, picked, togglePick, start, stop, reset, notices, dismiss, made }), [run, mode, setMode, picked, togglePick, start, stop, reset, notices, dismiss, made]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** The run, or a still one where the page has no provider (a viewer who does not own the project). */
export function useRun(): Run {
  return useContext(Ctx) ?? STILL;
}
const noop = () => {};
const STILL: Run = { run: IDLE, mode: "ai", setMode: noop, picked: new Set(), togglePick: noop, start: noop, stop: noop, reset: noop, notices: [], dismiss: noop, made: [] };
