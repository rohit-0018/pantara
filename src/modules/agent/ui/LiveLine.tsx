"use client";
// The one place Pantara AI's progress shows (design/31 "The live work line").
import { useEffect, useState } from "react";
import { Mark } from "@/ui/Mark";
import { workWords } from "./steps";
import { useWorkStates } from "./useWorkLive";

const ROTATE_MS = 2400;
const MIN_SHARE = 0.06;

/** The words of the current step: its own line first, then plain words of its kind, rotating unless motion is reduced (client call 2026-11-13). */
function useStepWord(status: string | null) {
  const [at, setAt] = useState({ s: status, i: 0 });
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAt((a) => ({ s: status, i: a.s === status ? a.i + 1 : 1 })), ROTATE_MS);
    return () => clearInterval(t);
  }, [status]);
  const { words } = workWords(status);
  return words[(at.s === status ? at.i : 0) % words.length]!;
}

export function LiveLine({ status, busy, still, ids }: { status: string | null; busy: boolean; /** a reply still coming from a tab since closed */ still?: boolean; /** the pieces of the newest run, in order */ ids: string[] }) {
  const states = useWorkStates(ids);
  const word = useStepWord(busy ? status : still ? "Still answering" : null);
  const making = states.find((w) => w?.state === "running");
  if (!busy && !still && !making) return null;
  const total = ids.length, done = states.filter((w) => w?.state === "done").length;
  const many = total > 1;
  const step = making ? `Making ${making.title}` : `${word}…`;
  const share = many ? Math.max(MIN_SHARE, done / total) : null;
  return (
    <div role="status" aria-live="polite" className="arrive relative -mb-1.5 mx-3.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-t-[16px] border border-b-0 border-line bg-sunk px-4 pt-2.5 pb-[17px]">
      <Mark size={18} className="mark-think shrink-0" />
      <span className="sr-only">Pantara AI is working{many ? ` · ${done} of ${total} made` : ""}</span>
      <span aria-hidden className="min-w-0 truncate text-[13.5px] font-semibold text-ink">{step}</span>
      <span aria-hidden className="shrink-0 text-[13px] text-ink-2 tabular-nums">{many ? <><b className="text-ink">{done}</b> of {total} made</> : null}</span>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-brand/15">
        <i className={`block size-full origin-left bg-brand transition-transform duration-500 ease-out motion-reduce:transition-none ${share === null ? "motion-safe:animate-pulse" : ""}`} style={{ transform: `scaleX(${share ?? 0.4})` }} />
      </span>
    </div>
  );
}
