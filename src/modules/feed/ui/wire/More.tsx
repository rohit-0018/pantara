"use client";
// A post's More, as X's "…" at the end of the header: a round grey button that tints on a pointer, opening a small menu under it with the
// acts that are not on the row, each a row with its icon (user 2026-11-27: "the three dot menu is bad"): Edit and Delete on your own post,
// Report on somebody else's. Choosing one turns the menu into that act's form, with a way back; Delete's form is the asking step (25 T-9).
// A click outside or Escape shuts it; Escape hands focus back to the button. Its word is "More" to a screen reader and to the tests.
import { useEffect, useRef, useState } from "react";

export type MoreItem = { key: string; label: string; icon: React.ReactNode; /** Delete: the disputed red */ danger?: boolean;
  /** the heading over its form */ title: string; /** the act's own form, drawn in the menu's place */ view: React.ReactNode };

const BACK = <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>;

export function More({ icon, items }: { icon: React.ReactNode; items: MoreItem[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<string | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!open || !d) return;
    const out = (e: PointerEvent) => { if (e.target instanceof Node && !d.contains(e.target)) d.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { d.open = false; d.querySelector("summary")?.focus(); } };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const item = items.find((i) => i.key === view);
  return (
    <details ref={ref} onToggle={(e) => { const o = e.currentTarget.open; setOpen(o); if (!o) setView(null); }} className="wire-more relative [&>summary::-webkit-details-marker]:hidden">
      <summary title="More" className="wa wa-more list-none"><span className="wa-i">{icon}</span><span className="sr-only">More</span></summary>
      <div className="wire-menu absolute right-0 top-[calc(100%+4px)] z-[25] w-[min(300px,calc(100vw-32px))] rounded-[16px] border border-line bg-surface p-1.5 shadow-[var(--lift-pop)]">
        {item ? (
          <div className="grid gap-2.5 p-1.5">
            <div className="flex items-center gap-1.5 -ml-1">
              <button type="button" onClick={() => setView(null)} aria-label="Back to the menu" className="grid place-items-center size-8 rounded-full text-ink-2 hover:bg-sunk hover:text-ink cursor-pointer">{BACK}</button>
              <b className={`text-[14px] font-bold ${item.danger ? "text-disputed-deep" : "text-ink"}`}>{item.title}</b>
            </div>
            {item.view}
          </div>
        ) : (
          <div role="menu" aria-label="More" className="grid">
            {items.map((i) => (
              <button key={i.key} type="button" role="menuitem" onClick={() => setView(i.key)}
                className={`flex items-center gap-3 h-10 px-3 rounded-[10px] text-[14px] font-semibold text-left cursor-pointer transition-colors ${i.danger ? "text-disputed-deep hover:bg-disputed-room" : "text-ink hover:bg-sunk"}`}>
                <span aria-hidden className="grid place-items-center w-5 shrink-0">{i.icon}</span>{i.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
