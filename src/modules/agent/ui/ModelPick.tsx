"use client";
// The model under the Studio's answers (Kirill 2026-11-16, and his review 2026-11-22: "Claude Opus should be added alongside existing Sonnet
// options; models ordered by credit usage; suggested and lower-cost options clearly identified"). The list is the server's
// (ENGINE_MODEL_CHOICES, core/engine/models), each model with its credit weight. A pick is kept in a cookie that the turn route reads and checks
// against that list, so it reaches the engine and the credits; the Studio weighs its prices by it (onPick). Hidden while the company's own key
// pays (the page sends no choices). Friendly names only, never a model's id (studio/ui/hue.ts).
import { useEffect, useId, useRef, useState } from "react";
import type { ModelChoice } from "@/core/engine/models";
import { MODEL_COOKIE } from "@/core/engine/model-pick";

/** What each family is for, said under its name; a model the list names but this does not know shows its credits only. */
const FAMILY: [RegExp, string][] = [
  [/haiku/i, "Quick answers and small edits"],
  [/sonnet/i, "Most conversations and plans"],
  [/opus/i, "Hard planning and long documents"],
  [/fable/i, "The most capable, for the hardest work"],
];
const whatOf = (label: string) => FAMILY.find(([re]) => re.test(label))?.[1] ?? null;
const short = (label: string) => label.replace(/^Claude /, "");
const credits = (times: number) => `${Number(times.toFixed(2))}× credits`;
/** The pick, for a year: the turn route reads it and checks it against the list. */
function keep(id: string) {
  document.cookie = `${MODEL_COOKIE}=${encodeURIComponent(id)}; path=/; max-age=31536000; samesite=lax`;
}

function Use({ n, of }: { n: number; of: number }) {
  return (
    <span aria-label={`Credit use ${n} of ${of}`} role="img" className="inline-flex items-center gap-[3px]">
      {Array.from({ length: of }, (_, i) => i + 1).map((k) => <span key={k} aria-hidden className={`h-2 w-[5px] rounded-[2px] ${k <= n ? "bg-brand" : "bg-line"}`} />)}
    </span>
  );
}

export function ModelPick({ choices, initial, disabled, onPick }: { choices: ModelChoice[]; /** the model picked, or the list's first */ initial: string; disabled?: boolean; onPick?: (id: string) => void }) {
  const [v, setV] = useState(initial);
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(false); // opens downwards when the box sits too near the top of the screen for the menu above it
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (choices.length < 2) return null; // one model is no choice
  // cheapest first (the order Kirill asked for); the server's first is what a turn uses when nothing is picked, so it is the suggested one
  const list = [...choices].sort((a, z) => a.times - z.times);
  const suggested = choices[0]!.id;
  const cheapest = list[0]!.times < choices[0]!.times ? list[0]!.id : null;
  const levels = [...new Set(list.map((c) => c.times))];
  const of = Math.min(4, levels.length);
  const use = (times: number) => (levels.length <= 4 ? levels.indexOf(times) + 1 : 1 + Math.round((levels.indexOf(times) * 3) / (levels.length - 1)));
  const on = choices.find((c) => c.id === v) ?? choices[0]!;
  const pick = (c: ModelChoice) => {
    setV(c.id); setOpen(false); onPick?.(c.id); keep(c.id);
  };
  return (
    <div ref={wrap} className="relative min-w-0">
      <button type="button" disabled={disabled} onClick={(e) => { setBelow(e.currentTarget.getBoundingClientRect().top < 400); setOpen((o) => !o); }} aria-expanded={open} aria-controls={`${id}-menu`}
        aria-label={`Model: ${on.label}. Change the model`} title="The model the Studio answers and breaks plans down with; credits are weighed per model"
        className="tap-44 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <span className="truncate">{short(on.label)}</span><Use n={use(on.times)} of={of} />
        <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><path d="M6 15l6-6 6 6" /></svg>
      </button>
      {open && (
        <div id={`${id}-menu`} className={`arrive absolute left-0 z-30 ${below ? "top-full mt-2" : "bottom-full mb-2"} w-[min(320px,calc(100vw-48px))] rounded-[18px] border border-line bg-paper p-1.5 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)]`} style={{ "--rise": below ? "-6px" : "6px" } as React.CSSProperties}>
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-3">Model, by credit use</p>
          <div role="radiogroup" aria-label="Model" className="grid gap-0.5">
            {list.map((c) => {
              const tag = c.id === suggested ? "Suggested" : c.id === cheapest ? "Lower cost" : null, what = whatOf(c.label);
              return (
                <button key={c.id} type="button" role="radio" aria-checked={c.id === on.id} onClick={() => pick(c)}
                  className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-[12px] px-2.5 py-2 text-left cursor-pointer hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${c.id === on.id ? "bg-sunk" : ""}`}>
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="text-[13.5px] font-semibold text-ink truncate">{c.label}</span>
                    {tag && <span className={`shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-semibold ${tag === "Suggested" ? "bg-brand text-[#1b1420]" : "border border-line text-ink-2"}`}>{tag}</span>}
                  </span>
                  <Use n={use(c.times)} of={of} />
                  <span className="col-span-2 text-[12px] text-ink-2">{what ? `${what} · ` : ""}{credits(c.times)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
