// What the figures refuse to say (pantara1 /consensus/limits, "Where the record runs out"): each question with the plain reason,
// and the rule in this app that makes it so. Nothing here is a figure; each line is a filter the price reads already apply.
import Link from "next/link";
import { H } from "@/ui/proto";

const LIMITS: { q: string; why: string; rule: string }[] = [
  { q: "What a field pays with fewer than three settled jobs", why: "Two prices are two deals, not a market. Under three, the field names its jobs and carries no figure.", rule: "three settled" },
  { q: "What open jobs will settle at", why: "Only work both sides confirmed counts. A posted price is an ask, and asks never move the figure.", rule: "settled only" },
  { q: "What a job you may not see settled at", why: "A job in a society's room or sent to one company is left out of your figures, so a narrow filter cannot reveal its price.", rule: "your view" },
  { q: "What a dispute was worth", why: "Work released or split by a person's decision is not a price both sides agreed, so it is left out.", rule: "decided disputes out" },
  { q: "What demonstration work pays", why: "Demo jobs show how the place works. They never enter a real figure.", rule: "demo out" },
  { q: "A price in another currency, converted", why: "Each currency is read on its own. A job settled in USD never moves a GBP figure; the converted amount beside a figure is a guide only.", rule: "one currency" },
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

// the limits as one grid cut by hairlines (2026-11-25), each with its sign, the question, the reason and the rule as a quiet pill; the
// grid rises in as it comes up the screen
export function Limits() {
  return (
    <section id="limits" aria-label="What it cannot tell you" className="scroll-rise grid gap-4 scroll-mt-20">
      <H sub={`${LIMITS.length} questions it refuses to answer, and why. Where the record runs out, the page says so instead of guessing.`}>What it cannot tell you</H>
      <ul className="grid gap-px rounded-[22px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] md:grid-cols-2 xl:grid-cols-3">
        {LIMITS.map((l, i) => (
          <li key={l.q} className="grid gap-3 content-start bg-surface p-5 min-w-0">
            <span aria-hidden className="grid place-items-center size-9 rounded-[10px] bg-sunk text-ink-2">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{SIGN[i]}</svg>
            </span>
            <span className="text-[15px] font-semibold leading-snug text-ink">{l.q}</span>
            <span className="text-[13px] text-ink-2 leading-[1.5]">{l.why}</span>
            <span className="justify-self-start inline-flex items-center h-6 px-2.5 rounded-full bg-sunk text-[11.5px] font-semibold text-ink-2">{l.rule}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The page's parts as quiet pills under the head, so each is one press away (pantara1's view chip row); each with a small arrow down. */
export function Jumps({ figures, alerts }: { figures: boolean; alerts: boolean }) {
  const go = [figures && ["#figures", "What a field pays"], ["#board", "The board"], alerts && ["#alerts", "Your alerts"], ["#limits", "What it cannot tell you"]].filter(Boolean) as [string, string][];
  return (
    <nav aria-label="On this page" className="arrive flex gap-1.5 flex-wrap -mt-2" style={{ "--delay": "100ms" } as React.CSSProperties}>
      {go.map(([href, label]) => (
        <Link key={href} href={href} className="group inline-flex items-center gap-1.5 min-h-8 px-3.5 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 transition-colors hover:bg-[color:var(--tint-brand)] hover:text-ink">
          {label}<svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transition-none"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
        </Link>
      ))}
    </nav>
  );
}
