"use client";
// Every plan side by side, in place of the capacity ladder (user 2026-11-28: the page redrawn to sell, "different elements"): what Pantara AI
// gives, how much runs at once, how far you reach and what only the bigger plans do, read from the plan rows (perks compareRows). A plan
// that includes a thing has its tick, drawn down its column as the rows come into view; one that does not has a quiet cross and says
// so to a screen reader. Your plan's column is marked. Keeps the ladder's anchor (#ladder), which other pages link to. 2026-11-28: the one
// place the features are told (the price cards above carry none), headed "What each plan includes", with Pantara Life under it on House.
// The differences stand out (client 2026-11-30): a row the plans differ on reads in full ink, and each plan's cell that adds to the plan
// before it sits on a tint of that plan's colour, so the eye runs straight to what a step up buys; a row every plan shares reads quiet, and
// "Only the differences" folds those away. The rows rise in as they come into view, each group's after its heading. Each plan's colour
// leads the eye down its own column (client via the user, 2026-12-01: "highlight the differences between plans and their colours and the
// animations"): pointing at a plan tints its whole column in that colour, and each cell that adds to the plan before it pops in its colour
// as its row comes into view, one plan after another. 2026-12-03 (client, "remove the boxes, yellow and purple, in Operator and House"): what a
// step up buys reads in full ink and pops in, on no box of its own; over each paid column what that plan is known for (perks PLAN_LEAD).
import { LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import { useState } from "react";
import { planHue } from "./plan-hue";
import { PLAN_LEAD, type Cell, type CompareGroup } from "./perks";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Whether the plans differ on a row. */
const differs = (cells: Cell[]) => new Set(cells.map(String)).size > 1;
/** Whether a plan's cell adds to the plan before it: a tick where it had none, or another figure. The first plan adds nothing. */
const adds = (cells: Cell[], i: number) => i > 0 && cells[i] !== false && String(cells[i]) !== String(cells[i - 1]);

/** A cell that adds to the plan before it pops into place in its plan's colour, one plan after another, as its row comes into view. */
const pop = (still: boolean, at: number) => (still ? {} : { initial: { scale: 0.6 }, whileInView: { scale: 1 }, viewport: { once: true, margin: "-30px" }, transition: { type: "spring" as const, bounce: 0.5, duration: 0.6, delay: 0.1 + at * 0.12 } });

function Mark({ cell, code, at, still, up }: { cell: Cell; code: string; at: number; still: boolean; up: boolean }) {
  const h = planHue(code);
  if (typeof cell === "string") return up ? <m.span className="compare-val compare-up tabular-nums font-semibold text-ink" {...pop(still, at)}>{cell}</m.span>
    : <span className="compare-val tabular-nums font-semibold text-ink">{cell}</span>;
  // a quiet cross, never a stroke that reads as a dash (no dashes in what a member reads)
  if (!cell) return <><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" className="inline-block text-ink-3 opacity-70"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg><span className="sr-only">Not included</span></>;
  return (
    <m.span className={`compare-val ${up ? "compare-up" : ""}`} {...(up ? pop(still, at) : {})}>
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" className="inline-block">
        <m.rect x="1" y="1" width="22" height="22" rx="7" fill={h.solid} style={{ transformOrigin: "12px 12px" }}
          initial={still ? false : { scale: 0.4 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: "-30px" }} transition={{ type: "spring", bounce: 0.5, duration: 0.55, delay: 0.05 + at * 0.12 }} />
        <m.path d="m7.4 12.6 3.1 3.1 6.1-6.6" stroke={h.on} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
          initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-30px" }} transition={{ duration: 0.45, ease: EASE, delay: 0.2 + at * 0.12 }} />
      </svg>
      <span className="sr-only">Included</span>
    </m.span>
  );
}

export function Compare({ plans, groups, mine }: { plans: { code: string; name: string }[]; groups: CompareGroup[]; /** your plan's code */ mine: string }) {
  const still = !!useReducedMotion();
  const [only, setOnly] = useState(false); // only the rows the plans differ on
  const [col, setCol] = useState<string | null>(null); // the plan pointed at: its column tinted in its colour
  const cell = (code: string) => `max-sm:text-[11.5px] px-0 sm:px-1 md:px-4 py-3.5 text-center align-middle ${code === mine ? "compare-mine" : ""}`;
  const tint = (code: string) => (code === col ? { "--col": planHue(code).solid } as React.CSSProperties : undefined);
  const point = (code: string) => ({ onPointerEnter: () => setCol(code), "data-col": code === col || undefined });
  const rise = (i: number) => (still ? {} : { initial: { y: 18 }, whileInView: { y: 0 }, viewport: { once: true, margin: "-20px" }, transition: { duration: 0.6, ease: EASE, delay: Math.min(i, 8) * 0.05 } });
  const shown = groups.map((g) => ({ ...g, rows: only ? g.rows.filter((r) => differs(r.cells)) : g.rows })).filter((g) => g.rows.length);
  const same = groups.reduce((n, g) => n + g.rows.filter((r) => !differs(r.cells)).length, 0);
  return (
    <LazyMotion features={domAnimation}>
      <section id="ladder" aria-labelledby="compare-h" className="grid grid-cols-[minmax(0,1fr)] gap-5 scroll-mt-6 min-w-0" style={{ viewTransitionName: "plan-table", viewTransitionClass: "plan-card" } as React.CSSProperties}>
        <div className="flex items-end justify-between gap-x-4 gap-y-3 flex-wrap">
          <div className="grid gap-1.5">
            <h2 id="compare-h" className="font-display font-[800] text-[22px] md:text-[26px] tracking-[-0.03em] leading-none">What each plan includes</h2>
          </div>
          {same > 0 && (
            <label className="inline-flex items-center gap-2.5 h-10 pl-3 pr-4 rounded-full bg-sunk text-[13.5px] font-semibold text-ink cursor-pointer select-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink">
              <input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} className="peer sr-only" />
              <span aria-hidden className="compare-switch relative w-9 h-5 rounded-full bg-line peer-checked:bg-brand transition-colors motion-reduce:transition-none" />
              Only the differences
            </label>
          )}
        </div>
        {/* relative: the cells' screen-reader words are placed inside this box, so on a phone the columns scrolled out of view never widen the page */}
        <div role="region" aria-label="The plans compared" tabIndex={0} className="relative rounded-[24px] bg-surface border border-line overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
          {/* on a phone the four columns share the card's width, so every plan is in view at once with nothing to slide */}
          <table className="w-full table-fixed sm:min-w-[440px] md:min-w-[620px] md:table-auto border-collapse text-[12.5px] sm:text-[13.5px] md:text-[14px]" onPointerLeave={() => setCol(null)}>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="compare-first text-left pl-2.5 pr-0 sm:pl-3 sm:pr-1 md:px-5 py-4 w-[90px] sm:w-[128px] md:w-[40%]"><span className="sr-only">What you get</span></th>
                {plans.map((p, i) => {
                  const h = planHue(p.code);
                  return (
                    <th key={p.code} scope="col" className={`compare-col ${cell(p.code)} py-5`} style={tint(p.code)} {...point(p.code)}>
                      <m.span className="inline-flex flex-col items-center gap-2" {...rise(i)}>
                        <span className="font-display font-[800] text-[15px] sm:text-[18px] tracking-[-0.02em] text-ink">{p.name}</span>
                        {PLAN_LEAD[p.code] && <span className="text-[11.5px] sm:text-[12px] leading-tight font-semibold" style={{ color: h.deep }}>{PLAN_LEAD[p.code]!.text}</span>}
                        {p.code === mine && <span className="rounded-full bg-ink text-paper px-2 sm:px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-semibold whitespace-nowrap">Your plan</span>}
                      </m.span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            {shown.map((g) => (
              <tbody key={g.name}>
                <tr>
                  <th scope="rowgroup" colSpan={plans.length + 1} className="compare-first text-left px-3 md:px-5 pt-6 pb-2 text-[13px] font-semibold text-ink-3">
                    <m.span className="inline-block" {...(still ? {} : { initial: { x: -14 }, whileInView: { x: 0 }, viewport: { once: true, margin: "-20px" }, transition: { duration: 0.6, ease: EASE } })}>{g.name}</m.span>
                  </th>
                </tr>
                {g.rows.map((r, ri) => {
                  const diff = differs(r.cells);
                  return (
                    <m.tr key={r.label} data-same={diff ? undefined : ""} className="compare-row border-t border-line-2 transition-colors hover:bg-[color:var(--tint-brand)]" {...rise(ri + 1)}>
                      <th scope="row" className={`compare-first text-left max-sm:text-[12px] pl-2.5 pr-0 sm:pl-3 sm:pr-1 md:px-5 py-3.5 ${diff ? "font-semibold text-ink" : "font-normal text-ink-3"}`}>{r.label}{!diff && <span className="sr-only">, the same on every plan</span>}</th>
                      {r.cells.map((c, i) => <td key={plans[i]!.code} className={`compare-col ${cell(plans[i]!.code)}`} style={tint(plans[i]!.code)} {...point(plans[i]!.code)}><Mark cell={c} code={plans[i]!.code} at={i} still={still} up={diff && adds(r.cells, i)} /></td>)}
                    </m.tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
        {/* Pantara Life on House (Kirill 2026-11-26: "a perk of House", "highlighted as a premium"): Coming soon, as no plan row carries it */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[18px] px-5 py-4" style={{ background: "var(--house-room)", color: "var(--house-ink)" }}>
          <b className="font-display font-[800] text-[16px] tracking-[-0.02em]">Pantara Life</b>
          <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--house-accent)", color: "var(--house-on)" }}>Coming soon on House</span>
          <span className="text-[13.5px]">Co-founders, mentors, investors and hires, matched from your record.</span>
        </div>
      </section>
    </LazyMotion>
  );
}
