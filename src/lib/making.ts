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

import { comparables, typeSettlements } from "./consensus";
import { TYPE_BY_CODE, DAY } from "./taxonomy";
import { BRICKS } from "./seed";
import type { DraftBlock, DraftBrick, DomainId, CutPath } from "./types";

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
  /* ⛔ ROUND 36 · N5 · THE COUNT IS THE POPULATION; THE MEDIAN IS THE DRAW.
     *`n` was `vals.length` — the length of a `.slice(0, 8)` — so the Studio
     printed "median of 8 settled" for `SEC.AUDIT.DIFF`, whose real settled
     population is 16. **36 of the 44 registry types understated themselves the
     same way.*** ⛔ **A DISPLAY LIMIT WEARING A POPULATION, and `consensus.ts`
     already carries the rule this broke in a third place: "`typeSettlements`
     reports the real population; `comparables` stays the eight most recent to
     draw."**
     ⚑ **THE MEDIAN DOES NOT MOVE.** *The draw is the eight most recent on
     purpose — a price is what this type settles for NOW — and widening it to
     the population would be a different figure wearing the same label.*
     ⚑ *And the thin bar is unchanged in every case: the draw is
     `min(population, 8)`, so fewer than three of one is fewer than three of the
     other.* */
  const population = typeSettlements(domain, typeCode).length;
  return { gbp: vals.length >= 3 ? median : 0, n: population, thin: population < 3, from: c.slice(0, 3).map((x) => x.brick) };
}

/* ⛔ ROUND 24 · H2 · `base()` IS GONE AND THIS IS WHAT REPLACED IT.
   *It read ONE fixed list out of `content.ts` and took no argument, which is
   why a bakery, a carbon registry and gibberish all came back as the same nine
   crypto-protocol jobs.* **The rows now come from `lib/cut/cutter.ts` — the
   template library first, a model where no template fits, and a refusal where
   neither can honestly answer.**
   ⚑ AND PRICING STAYS HERE, WHICH IS THE WHOLE POINT OF THE SPLIT. *A provider
   may never return a price; every figure on this surface is the median of
   settled comparables of the same type, computed from the same rows the
   refusal counts.* */
/* ⛔ ROUND 30 · M6 · EXPORTED, BECAUSE IT WAS ONLY EVER REACHED AT RENDER.
   *`shapes()` called it and `shapes()` draws a screen. `startCut` stored the
   cutter's RAW rows — unpriced — and `agreeCut` posted `r.openingPrice || 0`
   from them, so every job ever agreed out of the Studio went onto the Market at
   **zero** while the same objective rendered at its real figure.*
   ⛔ **THE PRICE A MEMBER SAW AND THE PRICE THE RECORD HELD WERE COMPUTED BY THE
   SAME FUNCTION AND ONLY ONE OF THEM WAS EVER WRITTEN DOWN.**
   ⚑ *It stays HERE — the split's own comment says why: a provider may never
   return a price, and every figure on this surface is the median of settled
   comparables. What changed is that the WRITE reaches it too.* */
export function price(rows: DraftBrick[]): DraftBrick[] {
  return rows.map((d) => {
    const p = priced(d.domain, d.typeCode);
    return { ...d, openingPrice: d.gap ? 0 : p.thin ? 0 : p.gbp, timing: d.timing ?? "on-confirmation" as const, upfront: d.upfront ?? 0 };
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

/* ─── ⛔ ROUND 36 · N3 · HOW A SHAPE IS SAID, AND IT HAS ONE HOME ────────────

   *The three shapes are defined here, so the words for them are here too.* **A
   card's `name` is a title — "One brick", "A block of 5, in order" — and this is
   the phrase that goes INTO a sentence**, which is what `/block/[id]` needs when
   it says what a member chose months ago.
   ⚑ *The two `mk` names below read it, so a rename cannot leave the Studio and
   the project page describing the same choice with different words.*        */
/* ⛔ ROUND 36 · N3 · THE TITLE A SENTENCE BECOMES, AND IT HAS ONE HOME.

   *Driven at 1440 and at 390: a member's own project drew its objective as the
   `h1` AND as the line directly beneath it — the same sentence twice, because
   the overlay had no name to give it and used the objective for both.*
   ⛔ **A BLOCK'S `name` IS A TITLE AND ITS `objective` IS THE SENTENCE IT CAME
   FROM; the fixture's 24 have always carried two different strings.**
   ⚑ *The `one` shape below did half of this inline — `/^I want to /` only — so
   "I want **a** settlement layer" kept its opener. One home, both callers.* */
export function titleOf(objective: string): string {
  const t = objective
    .replace(/^\s*(i (?:want|need|would like)(?: to)?|we (?:want|need)(?: to)?|can somebody|please)\s+/i, "")
    .replace(/^(a|an|the|some)\s+/i, "")
    .replace(/[.!?]+\s*$/, "")
    .trim();
  return t ? t[0].toUpperCase() + t.slice(1) : objective;
}

export const SHAPE_SAID: Record<DraftBlock["cut"], string> = {
  one: "as one brick",
  sequence: "in order",
  parallel: "run wide",
};

/** The three cuts, computed from one objective and the rows a cutter produced.
 *  ⛔ ROUND 24 · H2 · IT TAKES THE ROWS NOW. *The three shapes are a way of
 *  arranging work, and they were never the thing that decided what the work
 *  IS — that was `base()`, and `base()` was a constant.* */
export function shapes(objective: string, cut: { rows: DraftBrick[]; path: CutPath; confidence: number; from: string }): DraftBlock[] {
  const rows = price(cut.rows);
  if (!rows.length) return [];

  /* ONE · the whole objective as a single job, priced as the sum of the parts
     with nothing taken off, because one person carrying all of it is not
     cheaper — it is rarer. */
  const one: DraftBrick[] = [{
    seq: 1,
    typeCode: rows[0]?.typeCode ?? "PROTO.SOL.CORE",
    domain: rows[0]?.domain ?? ("PR" as DomainId),
    title: titleOf(objective),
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

  const { path: cutPath, confidence: cutConfidence, from: cutFrom } = cut;
  const mk = (id: string, cut: DraftBlock["cut"], name: string, headline: string, tradeoff: string, b: DraftBrick[]): DraftBlock => {
    const d = depthOf(b);
    return {
      id, cut, name, objective, headline, tradeoff, bricks: b,
      path: cutPath, confidence: cutConfidence, from: cutFrom,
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
    mk("seq", "sequence", `A block of ${rows.length}, ${SHAPE_SAID.sequence}`, "Every job waits on the one before it",
       "Easiest to check: each job waits for the one it rests on. It takes as long as the chain is deep.", sequence),
    mk("par", "parallel", `A block of ${rows.length}, ${SHAPE_SAID.parallel}`, "Only the dependencies that are real",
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
