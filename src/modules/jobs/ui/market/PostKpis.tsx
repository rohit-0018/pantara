"use client";
// The row under a post's picture: "View KPIs" on the left, which opens the job's checks (what done means, as the poster wrote them) inside
// the card below the row as a list of points on a quiet well, each pointed in the job's field colour, and the post's own icons (Ask, Share, Save) on the right as children. A job with no checks draws no button.
import { useId, useState } from "react";

export function PostKpis({ items, hue, children }: { items: string[]; /** the job's field colour, for the points */ hue: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <div className="flex items-center gap-2 pl-4 pr-2.5 pt-2 pb-2 min-w-0">
        {items.length > 0 && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
            className="inline-flex items-center gap-1.5 rounded-full px-3 h-8 text-[12.5px] font-semibold text-ink-2 bg-sunk hover:text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] cursor-pointer transition-colors">
            {open ? "Hide KPIs" : "View KPIs"}
            <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
          </button>
        )}
        {children}
      </div>
      {open && (
        <ul id={id} className="grid gap-2.5 mx-2.5 mb-2.5 rounded-[20px] bg-sunk px-4 py-4">
          {items.map((c, i) => (
            <li key={i} className="flex gap-3 items-start text-[14.5px] leading-[1.5] text-[color-mix(in_srgb,var(--color-ink)_88%,transparent)]">
              <span aria-hidden className="mt-[8px] w-[7px] h-[7px] rounded-full shrink-0" style={{ background: hue }} />
              <span className="min-w-0 [overflow-wrap:anywhere]">{c}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
