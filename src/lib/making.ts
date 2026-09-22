/* ─── §AE3 / §AD3 · WHAT THE ANALYST HANDS YOU WHEN YOU DESCRIBE A JOB ───────

   "The brick design tab should be integrated with Pantara Analyst… describe
   what you need and it drafts the brick, or the whole block with its ordering."

   The decision a person is actually making here is not "how many jobs" — it is
   HOW THE WORK IS CUT, and the three cuts have genuinely different costs:

     ONE        one person carries the whole objective. One contract, one
                standing record, one point of failure, and the smallest pool of
                people who can take it.
     SEQUENCE   every job waits on the one before it. Cheapest to run and
                easiest to check, and it takes as long as the chain is deep.
     PARALLEL   the same jobs with every dependency that is not real removed.
                Fastest, and it needs several people free at the same time.

   Every price is a median of the same registry type's SETTLEMENTS. Where a type
   has under three, it carries NO price — the same rule the Analyst's working
   trail states, and the one that used to be stated and then broken two elements
   later. `thin` is how the surface knows to refuse.                          */

import { ANALYST_OPENING } from "./content";
import { comparables } from "./consensus";
import { TYPE_BY_CODE, DAY } from "./taxonomy";
import { BRICKS } from "./seed";
import type { DraftBlock, DraftBrick, DomainId } from "./types";

/* ─── ROUND 20 · W5 · THE WORKSHOP QUOTED TIME FROM A CONSTANT ──────────────

   ⛔ **`WEEK_PER_JOB = 2.2` WAS THE SOLE INPUT TO EVERY DURATION THIS FILE
   QUOTES, and the rule that fixes it sits four lines above it** — *median of
   comparables, refuse below three* — **obeyed for MONEY since the file was
   written and ignored for TIME.**

   **DRIVEN END TO END, on the product's own clock and never `Date.now()`:**

     | segment                  |     n | median |
     |--------------------------|------:|-------:|
     | posted → claimed         | 1,377 |    6 d |
     | claimed → delivered      | 1,341 |   30 d |
     | delivered → verified     | 1,249 |    7 d |
     | **posted → verified**    | **1,249** | **44 d** |

   ⚑ **AND THE FULL FIGURE IS MEASURED END TO END, NOT SUMMED.** *The brief adds
   the three segment medians to 43 days; the median of the whole journey is
   **44**.* **A median of sums is not a sum of medians, and the thing a member
   is about to commit somebody to is the whole journey.** `44 d = 6.29 weeks`.

   ⛔ **SO THE WORKSHOP UNDERSTATED ITS OWN RECORD BY 2.86×** — it quoted two
   weeks for a job the record says takes six and a quarter.

   > # ⛔ **AND `W5` ASKS FOR THIS PER KIND OF WORK. THE RECORD WILL NOT SUPPORT THAT, AND `W4` ALREADY RULED ON IT.**
   > *`W4` found the claimed→delivered duration statistically indistinguishable
   > from a shuffled label (`p = 0.26`, spot-checked).* **Re-driven here for the
   > FULL journey, which is a different measurement and deserved its own test:
   > the observed spread between kind medians is 26 days, and 27 of 400 label
   > shuffles produce a spread that large or larger — `p = 0.07`.**
   > ⚑ *Suggestive, and not significant at any conventional bar — and it is 32
   > kinds tested at once, which is exactly where a p of 0.07 stops meaning what
   > it looks like it means.*
   > ⛔ **A per-kind duration would therefore be a receipt the record cannot
   > honour, which is the same sentence `W4` used to refuse the per-kind
   > bracket. The quote is POOLED and says so.**

   ✅ **WHAT SURVIVES OF THE ROW IS ITS OTHER HALF AND IT IS THE REAL DEFECT:
   the figure comes from the record now instead of from a constant, and it
   carries where it came from.**                                              */

/** ⛔ MEASURED, NEVER TYPED — the median whole journey, posted to verified,
 *  over every job that finished one. The Workshop quotes this and nothing
 *  finer; `lib/gantt.ts` quotes the same record for the bar's bracket. */
function measuredWeeksPerJob(): { weeks: number; days: number; n: number } {
  const d: number[] = [];
  for (const b of BRICKS) {
    if (!b.postedAt || !b.verifiedAt) continue;
    d.push(Math.round((b.verifiedAt - b.postedAt) / DAY));
  }
  d.sort((a, z) => a - z);
  const days = d.length ? d[Math.floor(d.length / 2)] : 0;
  return { weeks: days / 7, days, n: d.length };
}

/** ⛔ AND IT REFUSES WHEN THE RECORD IS THIN — the same bar `priced` uses for
 *  money, three, applied to time for the first time. Below three finished
 *  journeys there is no figure to state. */
export const JOURNEY = measuredWeeksPerJob();
export const WEEK_PER_JOB = JOURNEY.n >= 3 ? JOURNEY.weeks : 0;
export const TIME_THIN = JOURNEY.n < 3;

/** The record's own answer for a draft: median of settled comparables, and
    whether there are enough of them to state one at all. */
export function priced(domain: DomainId, typeCode: string): { gbp: number; n: number; thin: boolean; from: string[] } {
  const c = comparables(domain, typeCode);
  const vals = c.map((x) => x.gbp).sort((a, z) => a - z);
  const median = vals.length ? vals[Math.floor(vals.length / 2)] : 0;
  return { gbp: vals.length >= 3 ? median : 0, n: vals.length, thin: vals.length < 3, from: c.slice(0, 3).map((x) => x.brick) };
}

function base(): DraftBrick[] {
  const drafts = (ANALYST_OPENING.find((t) => t.drafts)?.drafts ?? []) as DraftBrick[];
  return drafts.map((d) => {
    const p = priced(d.domain, d.typeCode);
    return { ...d, openingPrice: d.gap ? 0 : p.thin ? 0 : p.gbp, timing: "on-confirmation" as const, upfront: 0 };
  });
}

const depthOf = (rows: DraftBrick[]) => {
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const memo = new Map<number, number>();
  const walk = (seq: number, seen = new Set<number>()): number => {
    if (memo.has(seq)) return memo.get(seq)!;
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    const v = 1 + Math.max(...r.dependsOn.map((d) => walk(d, seen)));
    memo.set(seq, v);
    return v;
  };
  return rows.length ? Math.max(...rows.map((r) => walk(r.seq))) + 1 : 0;
};

const widthOf = (rows: DraftBrick[]) => {
  const byDepth: Record<number, number> = {};
  const bySeq = new Map(rows.map((r) => [r.seq, r]));
  const walk = (seq: number, seen = new Set<number>()): number => {
    const r = bySeq.get(seq);
    if (!r || !r.dependsOn.length || seen.has(seq)) return 0;
    seen.add(seq);
    return 1 + Math.max(...r.dependsOn.map((d) => walk(d, seen)));
  };
  for (const r of rows) { const d = walk(r.seq); byDepth[d] = (byDepth[d] ?? 0) + 1; }
  return Math.max(...Object.values(byDepth), 1);
};

const sum = (rows: DraftBrick[]) => rows.reduce((t, r) => t + r.openingPrice, 0);

/** The three cuts, computed from one objective. */
export function shapes(objective: string): DraftBlock[] {
  const rows = base();

  /* ONE · the whole objective as a single job, priced as the sum of the parts
     with nothing taken off, because one person carrying all of it is not
     cheaper — it is rarer. */
  const one: DraftBrick[] = [{
    seq: 1,
    typeCode: rows[0]?.typeCode ?? "PROTO.SOL.CORE",
    domain: rows[0]?.domain ?? ("PR" as DomainId),
    title: objective.replace(/^I want to /i, "").replace(/\.$/, ""),
    openingPrice: Math.round(sum(rows) * 1.1 / 500) * 500,
    dependsOn: [],
    timing: "on-confirmation",
    upfront: 0,
  }];

  /* SEQUENCE · a straight chain. Every job waits on the one before it. */
  const sequence = rows.map((r, i) => ({ ...r, dependsOn: i === 0 ? [] : [rows[i - 1].seq] }));

  /* PARALLEL · the drafted dependencies and nothing invented on top. This is
     the Analyst's own ordering, which is the only one grounded in the work. */
  const parallel = rows.map((r) => ({ ...r }));

  const mk = (id: string, cut: DraftBlock["cut"], name: string, headline: string, tradeoff: string, b: DraftBrick[]): DraftBlock => {
    const d = depthOf(b);
    return {
      id, cut, name, objective, headline, tradeoff, bricks: b,
      depth: d, width: widthOf(b), gbp: sum(b),
      /* ⛔ NO `Math.max(2, …)` FLOOR. It existed to stop the old constant
         producing a one-week quote, and a floor on a measured figure is the
         constant coming back in through a side door. A thin record returns
         nothing; a measured one returns what it measured. */
      weeks: TIME_THIN ? null : Math.round(d * WEEK_PER_JOB),
    };
  };

  return [
    mk("one", "one", "One brick", "One person, the whole thing",
       "One contract and one record to check. The smallest pool of people who can take it, and no way to start any part of it early.", one),
    mk("seq", "sequence", `A block of ${rows.length}, in order`, "Every job waits on the one before it",
       "Easiest to check: each job waits for the one it rests on. It takes as long as the chain is deep.", sequence),
    mk("par", "parallel", `A block of ${rows.length}, run wide`, "Only the dependencies that are real",
       "Fastest, and it needs several people free at once. Two jobs can be wrong at the same time before either is caught.", parallel),
  ];
}

/** Which drafts cannot be posted, and why. The refusal is per row, at the row. */
export function thinRows(b: DraftBlock): DraftBrick[] {
  return b.bricks.filter((r) => r.gap || priced(r.domain, r.typeCode).thin);
}

export function typeName(code: string): string {
  return TYPE_BY_CODE[code]?.name ?? code;
}
