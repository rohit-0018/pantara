"use client";
// What money never buys (legacy/src/app/premium FREE_FOREVER and "What paying may move"), redrawn with the page (user 2026-11-28: a
// completely new look with different elements): the moves free on every plan run past on a slow belt, each with its tick, pausing under
// the pointer (the copy that closes the loop is hidden from assistive tech); under them the one promise, set large: no plan buys a better
// place. True of this build: plans set caps, credits, reach and SEO scans only; no ranking, score or search reads a plan.
const FREE = ["Post a job", "Take a job", "Make an offer", "Tick a delivery you received", "Be paid", "Keep your score", "Join a room", "Be found"];

function Belt({ copy }: { copy?: boolean }) {
  return (
    <ul aria-hidden={copy || undefined} className="free-run flex shrink-0 gap-3 pr-3">
      {FREE.map((f) => (
        <li key={f} className="inline-flex items-center gap-2.5 h-12 px-4 rounded-full text-[14.5px] font-semibold whitespace-nowrap" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0"><circle cx="12" cy="12" r="11" fill="var(--color-verified)" /><path d="m7.4 12.6 3.1 3.1 6.1-6.6" stroke="#1b1420" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          {f}
        </li>
      ))}
    </ul>
  );
}

export function NeverForSale() {
  return (
    <section aria-labelledby="free-h" className="grid grid-cols-[minmax(0,1fr)] gap-6 min-w-0">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="free-h" className="font-display font-[800] text-[32px] md:text-[44px] leading-none tracking-[-0.04em]">Free on every plan</h2>
        <span className="text-[13.5px] font-semibold text-ink-3">The {FREE.length} things money never buys</span>
      </div>
      <div className="free-belt relative overflow-hidden" role="group" aria-label="What every plan does for free">
        <div className="free-track flex w-max"><Belt /><Belt copy /></div>
      </div>
      <p className="font-display font-[800] text-[24px] md:text-[32px] leading-[1.12] tracking-[-0.03em] max-w-[36ch]">
        Never a better place. <span className="text-ink-3">No plan moves a score, a search result or the order of the Market.</span>
      </p>
    </section>
  );
}
