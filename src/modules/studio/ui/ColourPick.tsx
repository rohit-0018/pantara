"use client";
// Picking a logo's colours (call 2026-11-26, 18:40: "Why does it choose these colours? Why can I not pick other colours?"; the picker was
// there, as small rings nobody found): the drawing's colours as large chips, the one picked ringed; under it a row of colours to press and a
// "+" that opens any colour at all. A changed colour can go back to the one Pantara AI drew. Every colour is a rounded square, never a dot.
import { useEffect, useState } from "react";

/** A spread of colours to press, from near black to white through the hues; "+" is every other colour. */
export const PRESETS = ["#111111", "#ffffff", "#5b6473", "#e5484d", "#f76b15", "#ffb224", "#30a46c", "#12a594", "#0090ff", "#8e4ec6", "#e93d82"] as const;

/** A colour's code that copies itself when pressed (user 2026-11-26: "should be interactive"), saying so for a moment. */
export function CopyHex({ hex }: { hex: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 1400); return () => clearTimeout(t); }, [done]);
  return (
    <button type="button" onClick={() => void navigator.clipboard?.writeText(hex).then(() => setDone(true), () => {})} title="Copy the code" aria-label={`Copy ${hex}`}
      className="shrink-0 inline-flex items-center gap-1 h-7 px-2 rounded-full text-[12px] text-ink-2 tabular-nums hover:bg-line hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-ink">
      {done ? "Copied" : hex}
      <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{done ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}</svg>
      <span aria-live="polite" className="sr-only">{done ? "Copied" : ""}</span>
    </button>
  );
}

const RING = "shadow-[inset_0_0_0_1px_rgba(0,0,0,.14)]";

export function ColourPick({ swatches, colours, onChange }: {
  swatches: { name: string; hex: string }[]; /** the drawing's colour → the colour picked for it */ colours: Record<string, string>;
  /** null puts it back as drawn */ onChange: (from: string, to: string | null) => void;
}) {
  const [at, setAt] = useState(0);
  const sel = swatches[Math.min(at, swatches.length - 1)];
  if (!sel) return null;
  const now = (c: { hex: string }) => (colours[c.hex] ?? c.hex).toLowerCase();
  const moved = now(sel) !== sel.hex.toLowerCase();
  return (
    <fieldset className="grid gap-3 min-w-0">
      <legend className="text-[13px] font-semibold text-ink mb-2">Colours</legend>
      <div className="grid grid-cols-4 gap-2" aria-label="The logo's colours" role="group">
        {swatches.map((c, i) => (
          <button key={c.hex} type="button" aria-pressed={i === at} onClick={() => setAt(i)} title={`${c.name}: ${now(c)}`}
            className="group/chip grid gap-1.5 justify-items-center min-w-0 cursor-pointer rounded-[16px] p-1 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink">
            <span aria-hidden className={`block w-full aspect-square rounded-[14px] ${RING} transition-[transform,outline-color] duration-200 motion-reduce:transition-none outline-2 outline-offset-2 ${i === at ? "outline-ink" : "outline-transparent group-hover/chip:scale-[1.04]"}`} style={{ background: now(c) }} />
            <span className={`max-w-full truncate text-[11.5px] ${i === at ? "font-semibold text-ink" : "text-ink-2"}`}>{c.name}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2.5 rounded-[16px] bg-sunk p-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="min-w-0 truncate text-[12.5px] font-semibold text-ink">{sel.name}</span>
          <CopyHex hex={now(sel)} />
        </div>
        <div role="group" aria-label={`Pick a colour for ${sel.name}`} className="grid grid-cols-6 gap-1.5">
          {PRESETS.map((hex) => (
            <button key={hex} type="button" aria-label={`${sel.name} in ${hex}`} aria-pressed={now(sel) === hex} onClick={() => onChange(sel.hex, hex)}
              className={`aspect-square rounded-[9px] ${RING} cursor-pointer transition-transform duration-150 hover:scale-[1.08] motion-reduce:transition-none outline-2 outline-offset-2 ${now(sel) === hex ? "outline-ink" : "outline-transparent"} focus-visible:outline-ink`} style={{ background: hex }} />
          ))}
          {/* any colour at all: the browser's own picker, under a "+" */}
          <label title="Any colour" className="relative aspect-square rounded-[9px] grid place-items-center cursor-pointer text-ink-2 shadow-[inset_0_0_0_1.5px_var(--color-ink-3)] hover:text-ink hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
            <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8 3v10M3 8h10" /></svg>
            <input type="color" value={now(sel)} onChange={(e) => onChange(sel.hex, e.target.value.toLowerCase())} aria-label={`Any colour for ${sel.name}`} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
          </label>
        </div>
        {moved && <button type="button" onClick={() => onChange(sel.hex, null)} className="justify-self-start text-[12px] font-semibold text-ink-2 hover:text-ink cursor-pointer">Back to {sel.hex.toLowerCase()}</button>}
      </div>
    </fieldset>
  );
}
