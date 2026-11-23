"use client";
// The model under the Studio's answers (Kirill's review, 2026-11-22: "Claude Opus should be added alongside existing Sonnet options;
// models ordered by credit usage; suggested and lower-cost options clearly identified"). Front end only for now: the pick is held for
// the conversation on this screen and says it is a preview; the engine keeps its own model until the backend takes the choice. Friendly
// names only, never a model's id (studio/ui/hue.ts). Credit use is shown as a scale, not a number, until the backend prices each model.
import { useEffect, useId, useRef, useState } from "react";

export type ModelKey = "haiku" | "sonnet" | "opus" | "fable";
/** cheapest first: the order Kirill asked for */
export const MODELS: { key: ModelKey; name: string; use: 1 | 2 | 3 | 4; what: string; tag?: "Suggested" | "Lower cost" }[] = [
  { key: "haiku", name: "Claude Haiku", use: 1, what: "Quick answers and small edits", tag: "Lower cost" },
  { key: "sonnet", name: "Claude Sonnet", use: 2, what: "Most conversations and plans", tag: "Suggested" },
  { key: "opus", name: "Claude Opus", use: 3, what: "Hard planning and long documents" },
  { key: "fable", name: "Claude Fable", use: 4, what: "The most capable, for the hardest work" },
];
const SUGGESTED: ModelKey = "sonnet";

function Use({ n }: { n: number }) {
  return (
    <span aria-label={`Credit use ${n} of 4`} role="img" className="inline-flex items-center gap-[3px]">
      {[1, 2, 3, 4].map((k) => <span key={k} aria-hidden className={`h-2 w-[5px] rounded-[2px] ${k <= n ? "bg-brand" : "bg-line"}`} />)}
    </span>
  );
}

export function ModelPick() {
  const [model, setModel] = useState<ModelKey>(SUGGESTED);
  const [open, setOpen] = useState(false);
  const [below, setBelow] = useState(false); // opens downwards when the box sits too near the top of the screen for the menu above it
  const wrap = useRef<HTMLDivElement>(null);
  const id = useId();
  const on = MODELS.find((m) => m.key === model)!;
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector<HTMLButtonElement>("button")?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={wrap} className="relative min-w-0">
      <button type="button" onClick={(e) => { setBelow(e.currentTarget.getBoundingClientRect().top < 400); setOpen((o) => !o); }} aria-expanded={open} aria-controls={`${id}-menu`} aria-label={`Model: ${on.name}. Change the model`}
        className="tap-44 inline-flex max-w-full items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <span className="truncate">{on.name.replace("Claude ", "")}</span><Use n={on.use} />
        <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}><path d="M6 15l6-6 6 6" /></svg>
      </button>
      {open && (
        <div id={`${id}-menu`} className={`arrive absolute left-0 z-30 ${below ? "top-full mt-2" : "bottom-full mb-2"} w-[min(320px,calc(100vw-48px))] rounded-[18px] border border-line bg-paper p-1.5 shadow-[0_12px_40px_-12px_rgba(29,19,32,0.35)]`} style={{ "--rise": below ? "-6px" : "6px" } as React.CSSProperties}>
          <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-3">Model, by credit use</p>
          <div role="radiogroup" aria-label="Model" className="grid gap-0.5">
            {MODELS.map((m) => (
              <button key={m.key} type="button" role="radio" aria-checked={m.key === model} onClick={() => { setModel(m.key); setOpen(false); }}
                className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-[12px] px-2.5 py-2 text-left cursor-pointer hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${m.key === model ? "bg-sunk" : ""}`}>
                <span className="flex items-center gap-2 min-w-0">
                  <span className="text-[13.5px] font-semibold text-ink truncate">{m.name}</span>
                  {m.tag && <span className={`shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-semibold ${m.tag === "Suggested" ? "bg-brand text-[#1b1420]" : "border border-line text-ink-2"}`}>{m.tag}</span>}
                </span>
                <Use n={m.use} />
                <span className="col-span-2 text-[12px] text-ink-2">{m.what}</span>
              </button>
            ))}
          </div>
          <p className="px-2.5 pb-1.5 pt-2 text-[11.5px] leading-snug text-ink-3">Preview: the model you pick is used once model choice goes live. Until then the Studio answers with its usual model.</p>
        </div>
      )}
    </div>
  );
}
