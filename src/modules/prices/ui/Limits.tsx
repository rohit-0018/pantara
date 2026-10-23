// What the figures refuse to say (pantara1 /consensus/limits, "Where the record runs out"): each question with the plain reason,
// and the rule in this app that makes it so. Nothing here is a figure; each line is a filter the price reads already apply.
import Link from "next/link";
import { Chip } from "@/ui/proto";

const LIMITS: { q: string; why: string; rule: string }[] = [
  { q: "What a field pays with fewer than three settled jobs", why: "Two prices are two deals, not a market. Under three, the field names its jobs and carries no figure.", rule: "three settled" },
  { q: "What open jobs will settle at", why: "Only work both sides confirmed counts. A posted price is an ask, and asks never move the figure.", rule: "settled only" },
  { q: "What a job you may not see settled at", why: "A job in a society's room or sent to one company is left out of your figures, so a narrow filter cannot reveal its price.", rule: "your view" },
  { q: "What a dispute was worth", why: "Work released or split by a person's decision is not a price both sides agreed, so it is left out.", rule: "decided disputes out" },
  { q: "What demonstration work pays", why: "Demo jobs show how the place works. They never enter a real figure.", rule: "demo out" },
  { q: "A price in another currency, converted", why: "Each currency is read on its own. A job settled in USD never moves a GBP figure; the converted amount beside a figure is a guide only.", rule: "one currency" },
];

export function Limits() {
  return (
    <section id="limits" aria-labelledby="limits-h" className="grid gap-4 scroll-mt-20">
      <div className="grid gap-1">
        <h2 id="limits-h" className="font-display font-[800] text-[24px] tracking-[-0.04em]">What it cannot tell you</h2>
        <p className="text-[13.5px] text-ink-2">{LIMITS.length} questions it refuses to answer, and why. Where the record runs out, the page says so instead of guessing.</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {LIMITS.map((l) => (
          <li key={l.q} className="rounded-[20px] bg-surface p-5 grid gap-2 content-start">
            <span className="text-[15px] font-bold leading-snug tracking-[-0.01em]">{l.q}</span>
            <span className="text-[13px] text-ink-2 leading-[1.5]">{l.why}</span>
            <Chip className="justify-self-start min-h-7 px-3 text-[12px]">{l.rule}</Chip>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The page's parts as chips under the door, so each is one press away (pantara1's view chip row). */
export function Jumps({ figures, alerts }: { figures: boolean; alerts: boolean }) {
  const go = [figures && ["#figures", "What a field pays"], ["#board", "The board"], alerts && ["#alerts", "Your alerts"], ["#limits", "What it cannot tell you"]].filter(Boolean) as [string, string][];
  return (
    <nav aria-label="On this page" className="flex gap-1.5 flex-wrap -mt-3">
      {go.map(([href, label]) => <Link key={href} href={href} className="inline-flex items-center min-h-8 px-3.5 rounded-full bg-sunk text-[13px] font-semibold text-ink-2 hover:bg-line">{label}</Link>)}
    </nav>
  );
}
