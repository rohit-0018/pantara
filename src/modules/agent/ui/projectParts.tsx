"use client";
import { useState, type ReactNode } from "react";

const TINTS = ["pr", "fe", "in", "tk", "rs", "gr", "ds", "le"];
const DAY = 864e5;

/** Whole days from now to a due time (negative once late). */
export const daysTo = (at: number, now: number) => Math.ceil((at - now) / DAY);

export function Tile({ id, label, size = 28 }: { id: string; label: string; size?: number }) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const t = TINTS[h % TINTS.length];
  return (
    <span aria-hidden className="grid place-items-center shrink-0 rounded-[9px] text-[12px] font-semibold uppercase" style={{ width: size, height: size, background: `var(--color-d-${t}-room)`, color: `var(--color-d-${t}-deep)` }}>
      {(label.trim()[0] ?? "·")}
    </span>
  );
}

/** Done, moving and open as up to eight dots. */
export function DotMeter({ done, working, open }: { done: number; working: number; open: number }) {
  const total = done + working + open;
  if (!total) return null;
  const k = Math.min(1, 8 / total);
  const n = (v: number) => (v ? Math.max(1, Math.round(v * k)) : 0);
  const dots = [...Array(n(done)).fill("bg-verified"), ...Array(n(working)).fill("bg-brand"), ...Array(n(open)).fill("border border-ink-4")];
  return <span aria-hidden className="inline-flex gap-[3px]">{dots.map((c, i) => <span key={i} className={`w-1.5 h-1.5 rounded-full ${c}`} />)}</span>;
}

export function DueChip({ at, now }: { at: number | null; now: number | null }) {
  if (at === null || now === null) return null;
  const d = daysTo(at, now);
  const text = d < 0 ? `${-d}d late` : d === 0 ? "today" : `in ${d}d`;
  return <span className={`shrink-0 rounded-full px-1.5 text-[10.5px] font-semibold leading-[18px] ${d < 0 ? "bg-disputed-room text-disputed-deep" : d <= 2 ? "bg-delivered-room text-delivered-deep" : "bg-sunk text-ink-2"}`}>{text}</span>;
}

const svg = (d: ReactNode) => <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
export const SearchIcon = () => svg(<><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></>);
export const SortIcon = () => svg(<path d="M3 4h10M3 8h7M3 12h4" />);
export const Chevron = ({ open }: { open: boolean }) => <span className={`inline-block transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}>{svg(<path d="m6 3.5 4.5 4.5L6 12.5" />)}</span>;

export function Head(p: { title: string; lead?: ReactNode; q: string; setQ: (v: string) => void; sort?: string; onSort?: () => void }) {
  const [on, setOn] = useState(false);
  const t = p.title.toLowerCase();
  return (
    <>
      <div className="sticky top-0 z-10 bg-surface rounded-[15px] px-2 flex items-center gap-0.5 min-h-10">
        {p.lead ?? <span title={p.title} className="text-[11px] uppercase tracking-[0.14em] font-semibold text-ink-3 mr-auto min-w-0 truncate whitespace-nowrap">{p.title}</span>}
        <button type="button" onClick={() => { setOn(!on); if (on) p.setQ(""); }} aria-label={`Search ${t}`} aria-expanded={on} title="Search"
          className={`w-6 h-6 shrink-0 grid place-items-center rounded-md hover:text-ink hover:bg-sunk ${on ? "text-ink bg-sunk" : "text-ink-3"}`}><SearchIcon /></button>
        {p.onSort && <button type="button" onClick={p.onSort} aria-label={`Sort ${t}, now ${p.sort}. Change`} title={`Sorted by ${p.sort}`}
          className="h-6 px-1 shrink-0 grid grid-flow-col items-center gap-1 rounded-md text-ink-3 hover:text-ink hover:bg-sunk"><SortIcon /><span className="text-[10.5px] normal-case tracking-normal whitespace-nowrap @max-[300px]:hidden">{p.sort}</span></button>}
      </div>
      {on && <input type="search" autoFocus value={p.q} onChange={(e) => p.setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); p.setQ(""); } }} placeholder={`Filter ${t}`} aria-label={`Filter ${t}`} style={{ outline: "none" }}
        className="mx-2 mb-1 h-7 rounded-full bg-sunk px-3 text-[12.5px] text-ink placeholder:text-ink-3 focus:ring-2 focus:ring-inset focus:ring-brand/60 motion-safe:animate-[pop-in_160ms_ease-out]" />}
    </>
  );
}

export function ResizeGrip(p: { label: string; value: number; min: number; max: number; edge: "left" | "right"; onChange: (v: number) => void; onDrag: (e: React.PointerEvent) => void; className?: string; style?: React.CSSProperties }) {
  const grow = p.edge === "left" ? "ArrowLeft" : "ArrowRight";
  return (
    <div role="separator" aria-orientation="vertical" aria-label={p.label} title={p.label} tabIndex={0} aria-valuenow={p.value} aria-valuemin={p.min} aria-valuemax={p.max}
      onPointerDown={p.onDrag} onKeyDown={(e) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); p.onChange(Math.min(p.max, Math.max(p.min, p.value + (e.key === grow ? 24 : -24)))); }}
      className={`group absolute inset-y-0 w-3 -ml-1.5 z-20 cursor-col-resize ${p.className ?? ""}`} style={{ outline: "none", ...p.style }}>
      <span aria-hidden className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-0.5 transition-colors group-hover:bg-brand/50 group-focus-visible:bg-brand" />
      <span aria-hidden className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 grid place-items-center w-4 h-10 rounded-full bg-surface border border-line shadow-[0_1px_4px_rgba(29,19,32,0.12)] text-ink-3 transition-colors group-hover:text-ink group-hover:border-ink/30 group-focus-visible:border-brand group-focus-visible:text-ink">
        <svg width="6" height="14" viewBox="0 0 6 14" fill="currentColor"><circle cx="1" cy="2" r="1" /><circle cx="5" cy="2" r="1" /><circle cx="1" cy="7" r="1" /><circle cx="5" cy="7" r="1" /><circle cx="1" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
      </span>
    </div>
  );
}
