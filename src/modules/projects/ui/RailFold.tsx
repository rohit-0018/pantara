"use client";
// A rail section that is open on a wide screen and folded on a phone, so the strip under the head stays short.
import { useEffect, useRef } from "react";

export function RailFold({ id, title, meta, children }: { id: string; title: string; meta?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (box.current && window.matchMedia("(min-width: 1024px)").matches) box.current.open = true; }, []);
  return (
    <details ref={box} className="pj-fold group">
      <summary className="flex items-center gap-2 px-4 py-3 cursor-pointer list-none hover:bg-sunk/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
        <h2 id={id} className="text-[13.5px] font-semibold text-ink flex-1">{title}</h2>
        {meta && <span className="text-[12px] text-ink-3 tabular-nums">{meta}</span>}
        <svg className="pj-chev text-ink-3" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M3 4.5 6 7.5l3-3" /></svg>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
