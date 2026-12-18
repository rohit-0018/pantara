"use client";
// A long row of places on a phone, as one button that names where you are and opens the rest under it. Seventeen operator pages or eleven
// settings sections in a row that slides were cut at the screen's edge, most of them out of sight. Native <details>, so it opens without
// script; a pick, Escape or a press elsewhere folds it (data-menu: ui/MenuEscape).
import { useRef } from "react";

export function PhoneMenu({ label, here, className, children }: { /** what the menu holds, for a screen reader */ label: string; /** the place open now */ here: React.ReactNode; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={box} data-menu className={`group relative z-20 min-w-0 ${className ?? ""}`}>
      <summary className="flex items-center justify-between gap-3 min-h-11 px-4 rounded-full bg-surface text-[14px] font-semibold text-ink shadow-[inset_0_0_0_1px_var(--color-line)] cursor-pointer list-none [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span className="min-w-0"><span className="sr-only">{label}: </span>{here}</span>
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3 motion-safe:transition-transform group-open:rotate-180"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className="absolute inset-x-0 top-[calc(100%+6px)] rounded-[20px] bg-surface p-2 shadow-[inset_0_0_0_1px_var(--color-line),var(--lift-pop)]"
        onClick={(e) => { if ((e.target as Element).closest("a,button")) box.current?.removeAttribute("open"); }}>{children}</div>
    </details>
  );
}
