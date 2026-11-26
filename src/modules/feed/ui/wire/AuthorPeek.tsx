"use client";
// The poster's name answers a resting pointer: a line draws in under it (wire-depth.css), and after a beat a small card opens with the
// company's mark, its badges named and its record in two figures, the whole card a door to the record. A mouse nicety only: everything in
// it is said on the post already, so it is hidden from a screen reader and out of the tab order, and a touch never opens it.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Faced } from "@/ui/FaceName";
import { DemoMark } from "@/ui/prim";
import { Monogram } from "./Monogram";
import { BadgePills, hasBadges, type Badges } from "./Badges";
import "./wire-depth.css";

export type Author = { name: string; handle: string; face: string | null; badges: Badges; score: number | null; delivered: number; demo: boolean };

const W = 300;
const OPEN_MS = 420; // long enough that a pointer passing over a name on its way down the feed opens nothing
const SHUT_MS = 180; // short enough to cross the gap between the name and its card

export function AuthorPeek({ a, children }: { a: Author; children: React.ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [at, setAt] = useState<React.CSSProperties | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!at) return;
    const shut = () => { clearTimeout(timer.current); setAt(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") shut(); };
    window.addEventListener("scroll", shut, { capture: true, passive: true });
    window.addEventListener("resize", shut);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("scroll", shut, { capture: true }); window.removeEventListener("resize", shut); window.removeEventListener("keydown", esc); };
  }, [at]);

  const place = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - W - 8));
    // under the name, or over it when the screen has too little room left below
    setAt(window.innerHeight - r.bottom < 260 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  // the card is the name's child in React's tree, so moving onto it is not leaving the name: these two cover both
  const enter = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); if (!at) timer.current = setTimeout(place, OPEN_MS); };
  const leave = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") return; clearTimeout(timer.current); timer.current = setTimeout(() => setAt(null), SHUT_MS); };
  const press = (e: React.PointerEvent) => { if (anchor.current?.contains(e.target as Node)) { clearTimeout(timer.current); setAt(null); } };

  return (
    <span ref={anchor} className="wire-author inline-flex min-w-0" onPointerEnter={enter} onPointerLeave={leave} onPointerDown={press}>
      {children}
      {at && createPortal(
        <div aria-hidden style={{ ...at, width: W }} className={`wire-peek fixed z-[60] max-w-[calc(100vw-16px)] rounded-[22px] bg-surface border border-line shadow-[var(--lift-pop)] ${at.bottom !== undefined ? "origin-bottom-left" : "origin-top-left"}`}>
          <Card a={a} />
        </div>,
        document.body,
      )}
    </span>
  );
}

function Card({ a }: { a: Author }) {
  return (
    <Link href={`/record/${a.handle}`} tabIndex={-1} className="group/peek grid gap-3.5 p-4">
      <span className="flex items-center gap-3 min-w-0">
        <Monogram name={a.name} size={44} />
        <span className="grid gap-0.5 min-w-0">
          <span className="font-display font-[800] text-[16px] leading-[1.15] tracking-[-0.02em] text-ink truncate"><Faced face={a.face}>{a.name}</Faced>{a.demo && <DemoMark />}</span>
          <span className="text-[12.5px] text-ink-3 truncate">@{a.handle}</span>
        </span>
      </span>
      {hasBadges(a.badges) && <span className="flex flex-wrap gap-1.5"><BadgePills b={a.badges} /></span>}
      <span className="grid grid-cols-2 gap-2">
        <span className="rounded-[14px] bg-sunk px-3 py-2.5 grid gap-1 content-start">
          <span className="text-[11.5px] font-semibold text-ink-3">Score</span>
          <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] text-ink tabular-nums">{a.score ?? "Private"}</span>
        </span>
        <span className="rounded-[14px] bg-sunk px-3 py-2.5 grid gap-1 content-start">
          <span className="text-[11.5px] font-semibold text-ink-3">Delivered</span>
          <span className="font-display font-[800] text-[20px] leading-none tracking-[-0.03em] text-ink tabular-nums">{a.delivered}</span>
        </span>
      </span>
      <span className="inline-flex items-center justify-center gap-1.5 h-9 rounded-full text-[13px] font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-colors group-hover/peek:bg-[color:var(--tint-brand)]">
        Open the record
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover/peek:translate-x-0.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </span>
    </Link>
  );
}
