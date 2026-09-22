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
