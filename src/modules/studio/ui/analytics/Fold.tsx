"use client";
// A section that opens and closes (Kirill, call 2026-11-26: "the only part that's good is that you can open and close these"): a head that
// is one button, and a body that grows open and folds shut. While it moves the body clips; once open it does not, so a card's lift, its
// shadow and a focus ring are never cut by the fold. Closed, the body is inert (no focus inside it). Reduced motion opens and shuts at once.
import { useEffect, useId, useState } from "react";

const MOVE = "transition-[grid-template-rows] duration-[380ms] [transition-timing-function:cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none";

export function Fold({ head, open: start = true, label, className = "", headClass = "", bodyClass = "", children }: {
  /** what the head shows beside the chevron: a title, a figure */ head: React.ReactNode; open?: boolean;
  /** the section's name for a screen reader */ label: string; className?: string; headClass?: string; bodyClass?: string; children: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(start);
  // settled: the body is at rest and open, so nothing in it is clipped
  const [settled, setSettled] = useState(start);
  const toggle = () => { setSettled(false); setOpen((o) => !o); };
  // the transition's end settles it; under reduced motion there is none, so a timer does (and backs up a missed event)
  useEffect(() => { if (!open || settled) return; const t = setTimeout(() => setSettled(true), 420); return () => clearTimeout(t); }, [open, settled]);
  return (
    <section aria-label={label} data-open={open || undefined} className={className}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={toggle}
        className={`group/fold w-full flex items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${headClass}`}>
        <span className="min-w-0 flex-1">{head}</span>
        <span aria-hidden className={`shrink-0 grid place-items-center size-8 rounded-full bg-sunk text-ink-2 transition-[transform,background-color,color] duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] group-hover/fold:bg-line group-hover/fold:text-ink motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4.5 6 7.5l3-3" /></svg>
        </span>
      </button>
      <div id={id} inert={!open} className={`grid ${MOVE} ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        onTransitionEnd={(e) => { if (e.target === e.currentTarget && open) setSettled(true); }}>
        <div className={`min-h-0 ${open && settled ? "" : "overflow-hidden"}`}>
          <div className={bodyClass}>{children}</div>
        </div>
      </div>
    </section>
  );
}
