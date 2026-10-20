"use client";
// The prototype's shelf: one row of cards that scrolls sideways, with the ‹ › pair beside the heading's own button (ShelfArrows, given the
// shelf's id). Without script it is a plain scrolling row; every card is a link, so the keyboard reaches each one in order.

export function Shelf({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div id={id} className="grid grid-flow-col auto-cols-[minmax(272px,1fr)] md:auto-cols-[calc((100%-24px)/3)] gap-3 overflow-x-auto snap-x snap-mandatory pb-2 min-w-0 [scrollbar-width:thin] [&>*]:snap-start">
      {children}
    </div>
  );
}

const btn = "w-8 h-8 rounded-full border border-line bg-surface grid place-items-center text-[15px] hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** ‹ › for a shelf: the server leaves them out when everything fits on one row (more than three cards). */
export function ShelfArrows({ target, label }: { target: string; label: string }) {
  const go = (dir: 1 | -1) => { const el = document.getElementById(target); if (el) el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" }); };
  return (
    <span className="flex gap-2" role="group" aria-label={`Scroll ${label}`}>
      <button type="button" className={btn} onClick={() => go(-1)} aria-label={`Earlier in ${label}`} aria-controls={target}>‹</button>
      <button type="button" className={btn} onClick={() => go(1)} aria-label={`Later in ${label}`} aria-controls={target}>›</button>
    </span>
  );
}
