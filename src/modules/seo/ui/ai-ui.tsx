"use client";
// AI answers' shared type (2026-12-08, the owner: "full restyle", in the language of Money and Societies of 2026-12-07): a section's
// heading with its count, chips said in words, the quiet side card, and the "i" that holds the one piece of help a figure needs.
import { useEffect, useId, useRef, useState } from "react";
import "./ai.css";
import { Reveal } from "@/ui/motion";

export type Gate = { ok: true } | { ok: false; why: string };

export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
export const SIDE = "ai-side";
export const SIDE_H = "ai-side-h";
/** A ringed card in the wide column, and a ringed list whose rows part on hairlines. */
export const CARD = "ai-card rounded-[18px] bg-surface min-w-0";
export const ROWS = "ai-card rounded-[18px] bg-surface overflow-hidden grid min-w-0";
export const ROW_LI = "min-w-0 border-b border-line last:border-0";
/** A press inside a list row: tints in the brand under the pointer, as Money's rows. */
export const PRESS_ROW = "w-full text-left cursor-pointer transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink";
/** An empty section: a short title in a ringed strip. */
export const EMPTY = "rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]";

/** A share as a whole percent; "n/a" where nothing could be counted (never a dash). */
export const pct = (v: number | null) => (v === null ? "n/a" : `${Math.round(v * 100)}%`);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
export const day = (d: Date | string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** An answer's quote as text: its markdown (bold, italics, links, code) is not shown as marks (QA 15 Dec L6). */
export const unmarked = (s: string) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(?<![\w*])[*_]([^*_\s](?:[^*_]*[^*_\s])?)[*_](?![\w*])/g, "$1").replace(/`+/g, "");
/** A chip's colours by what it says: good news, bad news, a caution, or plain. */
export const TONE_CHIP = { good: "bg-verified-room text-verified-deep", bad: "bg-disputed-room text-disputed-deep", warn: "bg-[color-mix(in_srgb,var(--color-gold)_18%,transparent)] text-gold-ink", plain: "bg-sunk text-ink-2", brand: "bg-brand-soft text-brand-ink" } as const;

/** Figures side by side in a ringed strip, as the Societies glance. */
export function Cells({ cells }: { cells: { n: React.ReactNode; label: React.ReactNode }[] }) {
  return (
    <ul className="grid gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
      {cells.map((x, i) => (
        <li key={i} className="bg-surface grid gap-1 px-3 py-3 min-w-0">
          <b className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums text-ink">{x.n}</b>
          <span className="text-[12px] leading-tight text-ink-2">{x.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** A bar that draws in from its start, as long as its share, once it is seen (ui/motion Reveal: grows from nothing, the house's draw-in). */
export function Bar({ value, you = false, i = 0 }: { value: number | null; you?: boolean; i?: number }) {
  return (
    <Reveal as="span" aria-hidden className="block h-1.5 rounded-full bg-sunk overflow-hidden">
      <span className={`grow-x block h-full rounded-full ${you ? "bg-brand" : "bg-ink-3"}`} style={{ width: `${Math.round(Math.max(0, Math.min(1, value ?? 0)) * 100)}%`, "--i": i } as React.CSSProperties} />
    </Reveal>
  );
}

/** The "i" beside a heading or a label (as New society's): a press opens the note, a press anywhere else or Esc closes it. */
export function Info({ about, children, align = "left" }: { about: string; children: React.ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <span ref={box} className="relative inline-flex align-middle">
      <button type="button" aria-label={`About ${about}`} aria-expanded={open} aria-controls={id} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="grid place-items-center size-[18px] rounded-full bg-sunk text-[11px] font-bold italic font-serif text-ink-2 cursor-pointer transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">i</button>
      {open && (
        <span id={id} role="note" className={`ai-note absolute ${align === "right" ? "-right-2" : "-left-2"} top-[calc(100%+8px)] z-30 grid gap-1.5 w-[260px] max-w-[calc(100vw-56px)] rounded-[14px] bg-surface p-3 text-left text-[12.5px] font-normal not-italic tracking-normal leading-[1.5] text-ink-2 shadow-[0_12px_32px_-12px_rgba(20,13,28,0.35),inset_0_0_0_1px_var(--color-line)]`}>{children}</span>
      )}
    </span>
  );
}
