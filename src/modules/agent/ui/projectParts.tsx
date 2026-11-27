"use client";
import { type ReactNode } from "react";
import { CountUp } from "@/ui/CountUp";

const TINTS = ["pr", "fe", "in", "tk", "rs", "gr", "ds", "le"];


export function Tile({ id, label, size = 28 }: { id: string; label: string; size?: number }) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const t = TINTS[h % TINTS.length];
  return (
    <span aria-hidden className="grid place-items-center shrink-0 rounded-[9px] text-[12.5px] font-semibold" style={{ width: size, height: size, background: `var(--color-d-${t}-room)`, color: `var(--color-d-${t}-deep)` }}>
      {(label.trim()[0] ?? "·")}
    </span>
  );
}

/** The share of a project's jobs closed, as a ring that fills on arrival (client call 2026-11-04). */
export function ProgressRing({ pct, size = 76, dark }: { pct: number; size?: number; dark?: boolean }) {
  const stroke = size * 0.105, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <span className="relative grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgba(255,255,255,.12)" : "var(--color-sunk)"} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-brand)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c} ${c}`} className="ring-fill" style={{ "--off": c, "--to": c * (1 - pct) } as React.CSSProperties} />
      </svg>
      <b className="font-display font-[800] tabular-nums" style={{ fontSize: size * 0.22 }}><CountUp to={Math.round(pct * 100)} ms={1250} />%</b>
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
  return <span aria-hidden className="inline-flex gap-[3px]">{dots.map((c, i) => <span key={i} className={`w-2 h-1 rounded-[1px] ${c}`} />)}</span>;
}

const svg = (d: ReactNode) => <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
export const Chevron = ({ open }: { open: boolean }) => <span className={`inline-block transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-90" : ""}`}>{svg(<path d="m6 3.5 4.5 4.5L6 12.5" />)}</span>;

/** `inside`: the grip sits in a panel that clips what overflows it, so it is drawn wholly inside the panel's edge; centred on the edge, half
 *  of it was cut off (user 2026-11-26: "this button is halfway"). */
export function ResizeGrip(p: { label: string; value: number; min: number; max: number; edge: "left" | "right"; onChange: (v: number) => void; onDrag: (e: React.PointerEvent) => void; className?: string; style?: React.CSSProperties; inside?: boolean }) {
  const grow = p.edge === "left" ? "ArrowLeft" : "ArrowRight";
  return (
    <div role="separator" aria-orientation="vertical" aria-label={p.label} title={p.label} tabIndex={0} aria-valuenow={p.value} aria-valuemin={p.min} aria-valuemax={p.max}
      onPointerDown={p.onDrag} onKeyDown={(e) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); p.onChange(Math.min(p.max, Math.max(p.min, p.value + (e.key === grow ? 24 : -24)))); }}
      className={`group absolute inset-y-0 z-20 cursor-col-resize ${p.inside ? "w-6" : "w-3 -ml-1.5"} ${p.className ?? ""}`} style={{ outline: "none", ...p.style }}>
      <span aria-hidden className={`absolute inset-y-0 w-0.5 transition-colors group-hover:bg-brand/50 group-focus-visible:bg-brand ${p.inside ? "left-0" : "left-1/2 -translate-x-1/2"}`} />
      <span aria-hidden className={`absolute top-1/2 -translate-y-1/2 ${p.inside ? "left-1.5" : "left-1/2 -translate-x-1/2"} grid place-items-center w-4 h-10 rounded-full bg-surface border border-line shadow-[0_1px_4px_rgba(29,19,32,0.12)] text-ink-3 transition-colors group-hover:text-ink group-hover:border-ink/30 group-focus-visible:border-brand group-focus-visible:text-ink`}>
        <svg width="6" height="14" viewBox="0 0 6 14" fill="currentColor"><circle cx="1" cy="2" r="1" /><circle cx="5" cy="2" r="1" /><circle cx="1" cy="7" r="1" /><circle cx="5" cy="7" r="1" /><circle cx="1" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
      </span>
    </div>
  );
}
