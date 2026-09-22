/* ─── ROUND 20 · W7 · A JOB NOBODY TAKES IS BEING REFUSED AT A PRICE ────────

   ⛔ **A JOB NOBODY HAS TAKEN READS AS *WAITING*. IT IS BEING REFUSED BY THE
   MARKET, AND THE MARKET'S OWN NUMBER IS SITTING RIGHT THERE.**

   **DRIVEN, AND THE SHAPE IS EXACTLY WHAT THE ROW CLAIMS:** *of **33** open
   jobs inside projects, **9 are READY** — every job they wait on has closed, so
   nothing structural is stopping them — and **8 of those 9 have sat more than
   three times their field's median time to find a taker**. **Not one has ever
   been repriced.***

     `CP-0157`  350d  ×50   asking £851,880   the record says £118,320
     `TK-0227`  313d  ×52   asking  £21,100   the record says  £47,100
     `IN-0115`  417d  ×70   asking   £8,200   the record says  £12,100
     `FE-0290`  227d  ×38   asking   £7,900   the record says  £28,100
     `PR-0115`  408d  ×58   asking  £14,800   ⛔ refused, n=0 — prints nothing

   ⚑ **THE MEDIANS ARE NOT THE ROW'S AND THAT IS DELIBERATE.** *The row quotes
   n=15, 34, 29, 31; `consensus.ts`'s own `comparables` returns n=8 for each,
   and its number is what the product will print.* **A brief's figure and a
   function's figure disagreeing is a reason to use the function** — the
   direction is identical on every row, and a surface must quote the thing it
   can recompute.

   ⛔ **AND IT REFUSES WHEN THE RECORD IS THIN.** *`PR-0115` has **zero**
   comparables, so it gets no number — the same bar money and, since `W5`, time
   both obey.* **A job asking twice what its kind settles at has sat for 350
   days and nothing in this product has ever said so.**                       */

import { BRICKS, BRICK_BY_CODE } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { readiness } from "./blocks";
import { comparables } from "./consensus";
import type { Brick } from "./types";

/** the field's median days from posting to somebody taking it — measured,
 *  never typed, and the denominator of "how long is too long". */
const TAKER = (() => {
  const by: Record<string, number[]> = {};
  for (const b of BRICKS) {
    if (!b.postedAt || !b.claimedAt) continue;
    (by[b.domain] ??= []).push(Math.round((b.claimedAt - b.postedAt) / DAY));
  }
  const med: Record<string, number> = {};
  for (const [d, xs] of Object.entries(by)) { xs.sort((a, z) => a - z); med[d] = xs[Math.floor(xs.length / 2)]; }
  return med;
})();

export interface Stalled {
  brick: Brick;
  days: number;
  /** the field's median, and how many times over this job has run */
  median: number | null;
  times: number | null;
  asking: number;
  /** ⛔ null when the record is too thin to state one */
  record: number | null;
  n: number;
  /** what is behind it, waiting */
  blocking: number;
}

/** ⛔ READY AND UNCLAIMED. A job still waiting on another job is not being
 *  refused — its turn has not come, and `readiness` is the existing answer. */
export function stalledIn(bricks: Brick[]): Stalled[] {
  return bricks
    .filter((b) => b.state === "open" && !b.holder && readiness(b).state !== "waiting")
    .map((b) => {
      const vals = comparables(b.domain, b.typeCode).map((x) => x.gbp).sort((a, z) => a - z);
      const median = TAKER[b.domain] ?? null;
      const days = Math.max(0, Math.round((NOW - b.postedAt) / DAY));
      return {
        brick: b, days, median,
        times: median ? days / median : null,
        asking: b.consideration.reduce((t, p) => t + p.gbp, 0),
        record: vals.length >= 3 ? vals[Math.floor(vals.length / 2)] : null,
        n: vals.length,
        blocking: BRICKS.filter((x) => x.block === b.block && x.dependsOn.includes(b.code)).length,
      };
    })
    /* the longest refusal first — the age is the finding */
    .sort((a, z) => z.days - a.days);
}

/** ⛔ THE BAR IS THREE TIMES THE FIELD'S OWN MEDIAN, and it is a measurement
 *  rather than a taste: 8 of the 9 ready jobs are past it and the ninth is at
 *  exactly three. A job at 1.2× is simply new. */
export const REFUSED_AT = 3;
export const isRefused = (s: Stalled) => s.times !== null && s.times >= REFUSED_AT;

/* ─── ROUND 20 · W8 · WHAT IS HOLDING A PROJECT UP ──────────────────────────

   ⛔ **THE BOUNDARY WITH `W4`: the Gantt draws holding-up INSIDE a project, as
   the gap between one row and the next.** *Driven: **189** dependency edges,
   **146 of them with both ends in one project** — so the chart covers most of
   it.* **This exists for the half a project-scoped chart physically cannot
   draw: work behind a job that is OUTSIDE the project.**

   **DRIVEN, AND TWO OF THE ROW'S FIGURES NEEDED CORRECTING:**

     · **35** live project jobs have unfinished work behind them — ✅ exact.
     · ⚑ **15 of the 35** have some of that work OUTSIDE the project, not the
       21 the row claims. *Still forty-three per cent, and still invisible in
       every project-scoped view in the product.*
     · ⛔ **22 of 35 — 63% — HAVE NOBODY HOLDING THE JOB AT ALL.** ✅ the row's
       rate exactly. **A studio drawing "who is holding you up" as a roster of
       named people would point at the wrong thing twenty-two times in
       thirty-five, and would blame teammates for a hiring gap.**
     · ⚑ **AND THE ROW'S EXEMPLAR IS THE WRONG JOB.** *It names `FE-0136` with
       "6 jobs and £1,033,000 behind it, 3 in somebody else's business".
       Driven, `FE-0136` has **2 behind, none outside, £814,000**.* **The
       £1,031,760 cross-project stone is `RS-0143` — open, held by NOBODY, with
       work behind it in another project entirely.** *The story is true and it
       belongs to a different job, which is exactly why the surface computes it
       instead of quoting it.*                                                */

export interface Stone {
  brick: Brick;
  /** unfinished work that waits on this job */
  behind: Brick[];
  /** …of which this much is in some other project */
  outside: Brick[];
  otherProjects: number;
  /** …and this much is not in a project at all */
  solo: number;
  gbp: number;
  /** ⛔ THE DISTINCTION THE WHOLE ROW EXISTS FOR */
  empty: boolean;
  holder: string | null;
}

/** ⛔ THE ONE THING WITH THE MOST WORK QUEUED BEHIND IT, and whether it is a
 *  slow person or an empty seat. Sorted by what is at stake, never by age:
 *  the question here is what it is holding, not how long it has held it. */
export function holdingUp(bricks: Brick[]): Stone[] {
  return bricks
    .filter((b) => !["settled", "verified", "expired", "returned"].includes(b.state) || b.state === "returned")
    .map((b) => {
      const behind = BRICKS.filter((x) => x.dependsOn.includes(b.code)
        && !["settled", "verified"].includes(x.state));
      const outside = behind.filter((x) => x.block !== b.block);
      return {
        brick: b, behind, outside,
        /* ⛔ A SOLO BRICK IS OUTSIDE THIS PROJECT AND IS NOT "ANOTHER
           PROJECT". Driven on `BL-0117`: the one job behind `PR-0381` has no
           block at all, and the first draft printed "in no project" on the row
           and "in another project" in the sentence under it — the surface
           contradicting itself in two lines. */
        otherProjects: new Set(outside.map((x) => x.block).filter(Boolean)).size,
        solo: outside.filter((x) => !x.block).length,
        gbp: behind.reduce((t, x) => t + x.consideration.reduce((u, p) => u + p.gbp, 0), 0),
        empty: !b.holder,
        holder: b.holder ?? null,
      };
    })
    .filter((s) => s.behind.length > 0)
    .sort((a, z) => z.gbp - a.gbp);
}

/* ─── ROUND 20 · W10 · WHAT A PERSON OWES PEOPLE WHO ARE NOT YOU ────────────

   ⛔ **THE FACT NO IN-ONE-COMPANY TOOL CAN COMPUTE.** *Driven across all 24
   projects: of **105** holder-rows, **32 — thirty per cent — carry work overdue
   OUTSIDE that project**, and **21 of 24 projects** have at least one. Worst:
   **353** days, then 314, 253, 250.* **It is the best available predictor that
   a job slips, and the owner is told nowhere in the product.**

   ⚑ **AND MY FIRST MEASUREMENT WAS WRONG IN THE BRIEF'S FAVOUR, WHICH IS THE
   THIRD TIME THIS ROUND.** *Counting any unclosed brick past its deadline gave
   78 of 105 (74%), 24 of 24 projects and a worst of 1,153 days — because it
   swept in ancient `open` and `disputed` rows nobody is carrying.* **"Owe"
   means work somebody is actually holding: `held` or `delivered`.** *On that
   definition the figures match the brief exactly.*

   ⛔ **A COUNT AND AN AGE, NEVER THE JOB.** *`lib/viewbar.ts` can hide a job
   from a reader by track record — a roster is not a view, and naming a job the
   reader may not be allowed to see would leak through a people list.*      */

export interface Owes { n: number; days: number }

/** work this person is carrying, past its date, in some OTHER project. */
export function owesElsewhere(handle: string, notBlock: string | null | undefined): Owes | null {
  const rows = BRICKS.filter((x) => x.holder === handle
    && x.block !== notBlock
    && (x.state === "held" || x.state === "delivered")
    && x.deadline < NOW);
  if (!rows.length) return null;
  return { n: rows.length, days: Math.max(...rows.map((x) => Math.round((NOW - x.deadline) / DAY))) };
}
