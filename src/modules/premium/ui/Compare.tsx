"use client";
// Every plan side by side, in place of the capacity ladder (user 2026-11-28: the page redrawn to sell, "different elements"): what Pantara AI
// gives, how much runs at once, how far you reach and what only the bigger plans do, read from the plan rows (perks compareRows). A plan
// that includes a thing has its tick, drawn down its column as the rows come into view; one that does not has a quiet stroke and says
// so to a screen reader. Your plan's column is marked. Keeps the ladder's anchor (#ladder), which other pages link to. 2026-11-28: the one
// place the features are told (the price cards above carry none), headed "What each plan includes", with Pantara Life under it on Operator.
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { planHue } from "./plan-hue";
import type { Cell, CompareGroup } from "./perks";

const EASE = [0.16, 1, 0.3, 1] as const;

function Mark({ cell, code, at, still }: { cell: Cell; code: string; at: number; still: boolean }) {
  if (typeof cell === "string") return <span className="tabular-nums font-semibold text-ink">{cell}</span>;
  // a quiet cross, never a stroke that reads as a dash (no dashes in what a member reads)
  if (!cell) return <><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" className="inline-block text-ink-3 opacity-70"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg><span className="sr-only">Not included</span></>;
  const h = planHue(code);
  return (
    <>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" className="inline-block">
        <rect x="1" y="1" width="22" height="22" rx="7" fill={h.solid} />
        <m.path d="m7.4 12.6 3.1 3.1 6.1-6.6" stroke={h.on} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
          initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-30px" }} transition={{ duration: 0.45, ease: EASE, delay: 0.1 + at * 0.12 }} />
      </svg>
      <span className="sr-only">Included</span>
    </>
  );
}

export function Compare({ plans, groups, mine }: { plans: { code: string; name: string }[]; groups: CompareGroup[]; /** your plan's code */ mine: string }) {
  const still = !!useReducedMotion();
  const cell = (code: string) => `px-4 py-3.5 text-center align-middle ${code === mine ? "compare-mine" : ""}`;
  return (
    <LazyMotion features={domAnimation}>
      <section id="ladder" aria-labelledby="compare-h" className="grid grid-cols-[minmax(0,1fr)] gap-5 scroll-mt-6 min-w-0">
        <div className="grid gap-1.5">
          <h2 id="compare-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">What each plan includes</h2>
          <p className="text-[14px] text-ink-2">Every plan posts and takes jobs; this is what each one adds.</p>
        </div>
        {/* relative: the cells' screen-reader words are placed inside this box, so on a phone the columns scrolled out of view never widen the page */}
        <div className="relative rounded-[24px] bg-surface border border-line overflow-x-auto overscroll-x-contain">
          <table className="w-full min-w-[620px] border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="compare-first text-left px-5 py-4 w-[40%]"><span className="sr-only">What you get</span></th>
                {plans.map((p) => {
                  const h = planHue(p.code);
                  return (
                    <th key={p.code} scope="col" className={`${cell(p.code)} py-5`}>
                      <span className="inline-flex flex-col items-center gap-2">
                        <span aria-hidden className="w-3 h-3 rounded-[4px]" style={{ background: h.solid }} />
                        <span className="font-display font-[800] text-[18px] tracking-[-0.02em] text-ink">{p.name}</span>
                        {p.code === mine && <span className="rounded-full bg-ink text-paper px-2.5 py-0.5 text-[11.5px] font-semibold">Your plan</span>}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.name}>
                <tr>
                  <th scope="rowgroup" colSpan={plans.length + 1} className="compare-first text-left px-5 pt-6 pb-2 text-[13px] font-semibold text-ink-3">{g.name}</th>
                </tr>
                {g.rows.map((r) => (
                  <tr key={r.label} className="border-t border-line-2 transition-colors hover:bg-[color:var(--tint-brand)]">
                    <th scope="row" className="compare-first text-left font-normal text-ink-2 px-5 py-3.5">{r.label}</th>
                    {r.cells.map((c, i) => <td key={plans[i]!.code} className={cell(plans[i]!.code)}><Mark cell={c} code={plans[i]!.code} at={i} still={still} /></td>)}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        {/* Pantara Life on Operator (Kirill 2026-11-26: "highlighted as a premium"; client 2026-11-30: coming to Operator): Coming soon, as no plan row carries it */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[18px] px-5 py-4" style={{ background: "var(--house-room)", color: "var(--house-ink)" }}>
          <b className="font-display font-[800] text-[16px] tracking-[-0.02em]">Pantara Life</b>
          <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--house-accent)", color: "var(--house-on)" }}>Coming soon on Operator</span>
          <span className="text-[13.5px]">Co-founders, mentors, investors and hires, matched from your record.</span>
        </div>
      </section>
    </LazyMotion>
  );
}
