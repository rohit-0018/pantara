// What the figures refuse to say (pantara1 /consensus/limits, "Where the record runs out"). 2026-12-08: a quiet side card, one row per
// question with its sign in a soft square, the reason behind an "i". Nothing here is a figure; each line is a filter the price reads
// already apply.
import { Info } from "./Info";
import { SIDE, SIDE_H, COUNT } from "./type";
import "./prices.css";

const LIMITS: { q: string; why: string; rule: string }[] = [
  { q: "A field with fewer than three settled jobs", why: "Two prices are two deals, not a market. Under three, the field names its jobs and carries no figure.", rule: "three settled" },
  { q: "What open jobs will settle at", why: "Only work both sides confirmed counts. A posted price is an ask, and asks never move the figure.", rule: "settled only" },
  { q: "A job you may not see", why: "A job in a society's room or sent to one company is left out of your figures, so a narrow filter cannot reveal its price.", rule: "your view" },
  { q: "What a dispute was worth", why: "Work released or split by a person's decision is not a price both sides agreed, so it is left out.", rule: "decided disputes out" },
  { q: "What demonstration work pays", why: "Demo jobs show how the place works. They never enter a real figure.", rule: "demo out" },
  { q: "A price in another currency", why: "Each currency is read on its own. A job settled in USD never moves a GBP figure; the converted amount beside a figure is a guide only.", rule: "one currency" },
];

// each limit's sign, drawn on a 24-unit square: what the record will not say, read as a fence, an ask, an eye, a scale, a sample, a coin
const SIGN: React.ReactNode[] = [
  <><path d="M5 20V9M12 20V5M19 20v-8" /><path d="M3 20h18" /></>,
  <><path d="M4 7h16l-1.5 11.5a2 2 0 0 1-2 1.5h-9a2 2 0 0 1-2-1.5z" /><path d="M9 7V5.5a3 3 0 0 1 6 0V7" /></>,
  <><path d="M3 12s3.5-6.5 9-6.5S21 12 21 12s-3.5 6.5-9 6.5S3 12 3 12z" /><circle cx="12" cy="12" r="2.6" /><path d="M4 4l16 16" /></>,
  <><path d="M12 4v16M6 20h12" /><path d="m5 8 7-3 7 3M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z" /></>,
  <><rect x="4" y="5" width="16" height="14" rx="2.5" /><path d="m8 12 2.5 2.5L16 9" /></>,
  <><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.6 0-2.7.9-2.7 2.1 0 2.9 5.4 1.6 5.4 4 0 1.2-1.1 2-2.7 2-1.2 0-2.2-.5-2.7-1.4M12 6.5V8M12 16v1.5" /></>,
];

export function Limits() {
  return (
    <section id="limits" aria-labelledby="limits-h" className={`${SIDE} scroll-mt-20`}>
      <h2 id="limits-h" className={SIDE_H}>What it cannot tell you <span className={COUNT}>{LIMITS.length}</span></h2>
      <ul className="grid gap-3">
        {LIMITS.map((l, i) => (
          <li key={l.q} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 min-w-0">
            <span aria-hidden className="grid place-items-center size-8 rounded-[10px] bg-sunk text-ink-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{SIGN[i]}</svg>
            </span>
            <span className="text-[13.5px] font-semibold leading-snug text-ink">{l.q}</span>
            <Info about={l.rule} text={l.why} />
          </li>
        ))}
      </ul>
    </section>
  );
}
