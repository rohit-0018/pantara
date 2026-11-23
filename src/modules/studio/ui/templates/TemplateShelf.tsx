"use client";
// "Start from a template" under the empty Studio's suggestions (Kirill 2026-11-22): the platform templates as cards, six at first, a field
// filter, and the guided questions a card opens. Building hands the first message and the template's label to the conversation.
import { useMemo, useRef, useState } from "react";
import type { TemplateCard } from "./shape";
import { TemplateCardView } from "./TemplateCardView";
import { Reveal } from "@/ui/motion";
import { TiltCard } from "@/ui/TiltCard";
import { TemplateFlow } from "./TemplateFlow";

const FIRST = 6;

export function TemplateShelf({ cards, price, ai, why, onBuild }: { cards: TemplateCard[]; /** credits a build takes */ price: number; ai: boolean; why: string | null; onBuild: (brief: string, label: string) => void }) {
  const [field, setField] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<TemplateCard | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const fields = useMemo(() => {
    const by = new Map<string, { id: string; name: string; solid: string; n: number }>();
    for (const c of cards) { const f = by.get(c.field.id) ?? { ...c.field, n: 0 }; f.n++; by.set(c.field.id, f); }
    return [...by.values()].sort((a, z) => z.n - a.n || a.name.localeCompare(z.name));
  }, [cards]);
  const list = field ? cards.filter((c) => c.field.id === field) : cards;
  const shown = all ? list : list.slice(0, FIRST);
  const close = () => { setOpen(null); requestAnimationFrame(() => opener.current?.focus()); };
  const chip = (on: boolean) => `tap-44 inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200 motion-reduce:transition-none ${on ? "border-brand bg-brand text-[#1b1420]" : "border-line bg-surface text-ink-2 hover:bg-[color-mix(in_srgb,var(--color-brand)_18%,var(--color-surface))] hover:text-ink"}`;

  return (
    <section aria-labelledby="studio-templates" className="arrive grid gap-4" style={{ "--delay": "380ms" } as React.CSSProperties}>
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="grid gap-1">
          <h2 id="studio-templates" className="font-display text-[24px] font-[800] leading-none tracking-[-0.035em] md:text-[28px]">Start from a template</h2>
          <p className="text-[13.5px] text-ink-2">Complete starting points · no brand, funding or setup needed</p>
        </div>
        <span className="font-mono text-[12px] tabular-nums text-ink-3">{cards.length} templates</span>
      </header>
      {fields.length > 1 && (
        <div role="group" aria-label="Filter templates by field" className="flex gap-1.5 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button type="button" aria-pressed={!field} onClick={() => { setField(null); setAll(false); }} className={chip(!field)}>All</button>
          {fields.map((f) => (
            <button key={f.id} type="button" aria-pressed={field === f.id} onClick={() => { setField(field === f.id ? null : f.id); setAll(false); }} className={chip(field === f.id)}>
              <span aria-hidden className="size-2 rounded-[3px]" style={{ background: f.solid }} />{f.name}<span className="font-mono text-[11px] opacity-80">{f.n}</span>
            </button>
          ))}
        </div>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* the Market's motion (2026-11-23): each card rises as it comes up the screen and leans toward the pointer, its bricks and its
            coverage drawing in once it is on screen */}
        {shown.map((c, i) => <li key={c.label} className="min-w-0"><Reveal className="scroll-rise h-full"><TiltCard max={4}><TemplateCardView card={c} price={price} delay={i < 12 ? 120 + i * 30 : 0} onOpen={(el) => { opener.current = el; setOpen(c); }} /></TiltCard></Reveal></li>)}
      </ul>
      {list.length > FIRST && (
        <button type="button" onClick={() => setAll((a) => !a)} aria-expanded={all} className="btn-depth tap-44 justify-self-center rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink hover:bg-sunk">
          {all ? "Show fewer" : `Show all ${list.length}`}
        </button>
      )}
      {open && <TemplateFlow key={open.label} card={open} price={price} ai={ai} why={why} onClose={close} onBuild={(brief) => { const label = open.label; setOpen(null); onBuild(brief, label); }} />}
    </section>
  );
}
