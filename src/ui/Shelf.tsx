"use client";
// The prototype's shelf: one row of cards that scrolls sideways, with the ‹ › pair beside the heading's own button (ShelfArrows, given the
// shelf's id). Without script it is a plain scrolling row; every card is a link, so the keyboard reaches each one in order.

export function Shelf({ id, children, tiles }: { id: string; children: React.ReactNode; /** the prototype's 212-wide tiles, about six to a row */ tiles?: boolean }) {
  return (
    <div id={id} className={`grid grid-flow-col gap-3.5 overflow-x-auto snap-x snap-mandatory pt-1 pb-2 min-w-0 [scrollbar-width:thin] [&>*]:snap-start ${tiles ? "auto-cols-[212px]" : "auto-cols-[minmax(272px,1fr)] md:auto-cols-[calc((100%-24px)/3)]"}`}>
      {children}
    </div>
  );
}

// the prototype's pair (legacy Room.tsx Arrow): 32px squares on the sunk ground, a drawn chevron
const btn = "w-8 h-8 rounded-[10px] bg-sunk grid place-items-center hover:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand transition-colors";
const Chevron = ({ back }: { back?: boolean }) => <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden style={{ transform: back ? "rotate(180deg)" : undefined }}><path d="M4.5 2.5L8.5 6.5L4.5 10.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** ‹ › for a shelf: the server leaves them out when everything fits on one row (more than three cards). */
export function ShelfArrows({ target, label }: { target: string; label: string }) {
  const go = (dir: 1 | -1) => { const el = document.getElementById(target); if (el) el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: "smooth" }); };
  return (
    <span className="flex gap-1.5" role="group" aria-label={`Scroll ${label}`}>
      <button type="button" className={btn} onClick={() => go(-1)} aria-label={`Earlier in ${label}`} aria-controls={target}><Chevron back /></button>
      <button type="button" className={btn} onClick={() => go(1)} aria-label={`Later in ${label}`} aria-controls={target}><Chevron /></button>
    </span>
  );
}
