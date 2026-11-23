"use client";
// The run over the map (Kirill, 2026-11-22): Pantara AI first, or only the bricks picked on the map, then Run. A preview until the
// plan-wide run exists: progress is simulated and nothing is made or charged, and the bar says so.
import { useRef } from "react";
import { overall } from "../../run-preview";
import { useRun } from "../run-context";
import { Bolt, Tag } from "./marks";

const MODES = [{ id: "ai", word: "Pantara AI first" }, { id: "pick", word: "Only what I pick" }] as const;

export function RunBar({ list }: { /** what Run would make in the current mode */ list: string[] }) {
  const { run, mode, setMode, picked, start, stop, reset } = useRun();
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const total = Object.keys(run.progress).length;
  const status = run.phase === "running" ? `Pantara AI: ${run.finished.length} of ${total} made`
    : run.phase === "done" ? `${run.finished.length} made in the preview`
    : mode === "pick" ? (picked.size ? `${list.length} picked` : "Pick bricks on the map")
    : list.length ? `${list.length} brick${list.length === 1 ? "" : "s"} for Pantara AI` : "Nothing left for Pantara AI";
  const arrows = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : MODES.length - 1)) % MODES.length;
    setMode(MODES[n]!.id); radios.current[n]?.focus();
  };
  return (
    <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 border-b border-line bg-surface">
      <div role="radiogroup" aria-label="What the run makes" className="inline-flex p-1 rounded-full bg-sunk">
        {MODES.map((m, i) => {
          const on = mode === m.id;
          return (
            <button key={m.id} ref={(el) => { radios.current[i] = el; }} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} disabled={run.phase === "running"}
              onClick={() => setMode(m.id)} onKeyDown={(e) => arrows(e, i)}
              className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap cursor-pointer transition-colors duration-200 disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand
                ${on ? "bg-brand text-[#1b1420]" : "text-ink-2 hover:text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]"}`}>{m.word}</button>
          );
        })}
      </div>
      <span className="text-[12.5px] text-ink-2 tabular-nums min-w-0" aria-live="polite">{status}</span>
      <span className="ml-auto inline-flex items-center gap-2">
        <Tag title="A preview: the run is simulated, nothing is made or charged">Preview</Tag>
        {run.phase === "running" ? (
          <button type="button" onClick={stop} className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink cursor-pointer hover:bg-sunk transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Stop</button>
        ) : run.phase === "done" ? (
          <button type="button" onClick={reset} className="h-9 px-4 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink cursor-pointer hover:bg-sunk transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Reset</button>
        ) : (
          <button type="button" onClick={() => start(list)} disabled={!list.length}
            className="btn-depth h-9 px-4 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-brand-lo disabled:bg-sunk disabled:text-ink-3 disabled:cursor-not-allowed">
            <Bolt size={13} />{mode === "pick" && list.length ? `Run ${list.length}` : "Run"}
          </button>
        )}
      </span>
      {run.phase === "running" && (
        <span aria-hidden className="absolute left-0 right-0 bottom-[-1px] h-[2px] bg-transparent">
          <span className="block h-full bg-brand transition-[width] duration-150 ease-linear motion-reduce:transition-none" style={{ width: `${Math.round(overall(run) * 100)}%` }} />
        </span>
      )}
    </div>
  );
}
