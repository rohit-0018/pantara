/* ─── ROUND 20 · W4 · ONE TIME AXIS ─────────────────────────────────────────

   > # ⛔ **THE PRODUCT ARGUES WITH ITSELF ON `BL-0208` AND IT IS ON THE SCREEN TODAY.**
   > *Driven, not read off the source:* **`LE-0136` is dated `2026-10-02` under
   > *When it lands*, and a thousand pixels above, under *The steps*, the same
   > page says it cannot be taken until `SC-0164` closes — and `SC-0164` is
   > dated `2026-10-19`.* **The last job in the chain is dated seventeen days
   > BEFORE the job it waits on.**
   >
   > **Nobody can see it because ORDER is drawn on one axis and TIME on another
   > and the page never puts them together.** *A Gantt is those two sections
   > merged. That is the whole argument, and it costs no new data.*

   ── WHAT PAID FOR IT, VERIFIED HERE RATHER THAN TAKEN ──────────────────────

   **1,341 of 1,470 bricks carry both a `claimedAt` and a `deliveredAt`; 164
   declare `dependsOn`; 155 sit in a block.** *Driven this session.*

   ⛔ **AND PER-KIND DURATIONS ARE NOT REAL, WHICH DECIDES THE WHOLE DESIGN.**
   `seed.ts` draws every duration from one uniform with no reference to
   `typeCode`. *Spot-checked rather than taken on faith: the observed spread
   between kind medians is **22 days**, and **105 of 400 label shuffles produce
   a spread that large or larger — p = 0.26.*** **A quarter of random
   relabellings look like this, so the kind label carries no information.**

   ✅ **SO A BAR MAY CLAIM THE POOLED FIGURE AND NOTHING FINER:** *"30d typical ·
   17–44 · from 1,341 finished jobs"* — never *"from 128 of this kind"*, which
   is a receipt the record cannot honour.

   ⛔ **AND NOTHING HERE READS THE REAL CLOCK.** `NOW` is frozen in
   `taxonomy.ts` and the chart takes its present from there. *Round twenty's
   `W3` cost an hour to this exact fault: a figure driven with `Date.now()`
   disagrees with the product by the age of the pinned clock and looks for all
   the world like a stale document.*                                          */

import { BRICKS, BRICK_BY_CODE } from "./seed";
import { NOW, DAY } from "./taxonomy";
import { isClosed, topo } from "./blocks";
import type { Brick } from "./types";

/* ─── THE POOLED RECORD, COMPUTED ONCE ──────────────────────────────────── */

function pooled() {
  const d: number[] = [];
  for (const b of BRICKS) {
    if (!b.claimedAt || !b.deliveredAt) continue;
    /* ⛔ ROUND 23 · G6 · A ZERO-LENGTH SPAN IS NOT A FINISHED JOB'S DURATION.
       `lib/db/jobs.ts` stamps a job a member moved at the product's pinned
       present, so one taken and delivered in the same session carries
       `claimedAt === deliveredAt`. **Without this line the overlay would walk
       the pooled percentiles and the provenance count the chart quotes — a
       figure this file's own header says nothing may move.** *Driven on the
       record before it was written: 1,341 pairs, 0 of them zero-length, so it
       changes nothing today and makes the drift impossible tomorrow.* */
    if (b.deliveredAt === b.claimedAt) continue;
    d.push(Math.round((b.deliveredAt - b.claimedAt) / DAY));
  }
  d.sort((a, z) => a - z);
  const at = (p: number) => d[Math.floor(d.length * p)];
  return { p25: at(0.25), median: at(0.5), p75: at(0.75), n: d.length };
}
export const POOLED = pooled();

/* ─── ROUND 20 · W12 · THE BAR IS DERIVED. NOBODY CHOSE 75. ─────────────────

   ⛔ **FOUR CANDIDATE BARS, EACH RUN AGAINST ALL 1,341 FINISHED JOBS, ASKING
   WHAT SHARE OF FINISHED WORK EACH WOULD HAVE FLAGGED BEFORE IT FINISHED:**

     | Tukey fence, Q3 + 1.5·IQR = 84.5d |    **0** of 1,341 (0.0%) |
     | median, 30d                       |  649 of 1,341 (48.4%)   |
     | p90, 54d                          |  116 of 1,341  (8.7%)   |
     | **p75, 44d**                      |  324 of 1,341 (24.2%)   |

   ⚑ **THE STATISTIC EVERYONE REACHES FOR IS DEAD HERE.** *The longest job this
   record has ever finished is **60 days** and the Tukey fence is 84.5 — an
   outlier rule on a distribution with no tail fires never.* **The median is
   useless the other way: it flags half the record by construction.**

   ⛔ **SO A SECOND MEASUREMENT CHOSE BETWEEN p75 AND p90: when a job crosses
   the bar, how much of it is still left, against the cheapest remedy the record
   measures?**

     crossing p50 → **14** days still remaining
     crossing p75 → **8**
     crossing p90 → **4**
     the record's own median time for a job to find a taker → **6**

   > # ⛔ **p90's WARNING ARRIVES WITH LESS LEAD TIME THAN THE FASTEST AVAILABLE FIX. p75's DOES NOT.**
   > **THE BAR IS THE HIGHEST QUANTILE WHOSE MEDIAN REMAINING TIME STILL
   > EXCEEDS THE RECORD'S OWN MEDIAN TIME TO FIND A TAKER.** *That rule selects
   > p75 on today's numbers and **would re-select itself if the numbers
   > moved** — which is why it is written as the rule and not as the answer.*

   ⛔ **AND THE OBJECT NEVER READS "LATE".** *It reads **"running 254 days · 0
   of 1,341 finished jobs took that long"**.* **The count is the argument, and
   a reader must be able to say the sample is wrong.**                        */

function slipBar() {
  const d: number[] = [];
  for (const b of BRICKS) {
    if (!b.claimedAt || !b.deliveredAt) continue;
    /* ⛔ ROUND 23 · G6 · A ZERO-LENGTH SPAN IS NOT A FINISHED JOB'S DURATION.
       `lib/db/jobs.ts` stamps a job a member moved at the product's pinned
       present, so one taken and delivered in the same session carries
       `claimedAt === deliveredAt`. **Without this line the overlay would walk
       the pooled percentiles and the provenance count the chart quotes — a
       figure this file's own header says nothing may move.** *Driven on the
       record before it was written: 1,341 pairs, 0 of them zero-length, so it
       changes nothing today and makes the drift impossible tomorrow.* */
    if (b.deliveredAt === b.claimedAt) continue;
    d.push(Math.round((b.deliveredAt - b.claimedAt) / DAY));
  }
  d.sort((a, z) => a - z);
  const at = (p: number) => d[Math.floor(d.length * p)];
  const taker: number[] = [];
  for (const b of BRICKS) {
    if (!b.postedAt || !b.claimedAt) continue;
    taker.push(Math.round((b.claimedAt - b.postedAt) / DAY));
  }
  taker.sort((a, z) => a - z);
  const reclaim = taker[Math.floor(taker.length / 2)] ?? 0;

  /* highest quantile whose median remaining still exceeds the re-claim time */
  let chosen = { q: 0.5, days: at(0.5) };
  for (const q of [0.5, 0.75, 0.9, 0.95]) {
    const bar = at(q);
    const rest = d.filter((x) => x > bar).map((x) => x - bar).sort((a, z) => a - z);
    const remaining = rest.length ? rest[Math.floor(rest.length / 2)] : 0;
    if (remaining > reclaim) chosen = { q, days: bar };
  }
  return {
    q: chosen.q, days: chosen.days, reclaim, n: d.length,
    /** how many finished jobs ever ran longer than a given number of days */
    longerThan: (days: number) => d.filter((x) => x > days).length,
  };
}

/** ⛔ THE BAR, DERIVED AT REQUEST TIME AND NEVER TYPED. */
export const SLIP = slipBar();

/* ─── A ROW ─────────────────────────────────────────────────────────────── */

export interface GanttRow {
  brick: Brick;
  /** ⛔ THE FACT BAR — the only thing that actually happened. `null` when
   *  nobody has claimed it, which is the COMMON case and not the exception. */
  fact: { from: number; to: number } | null;
  /** ⛔ WHERE JOBS OF THIS SORT NORMALLY FINISH, from the pooled record. It
   *  starts at the real claim when there is one and at the projected start
   *  when there is not. */
  bracket: { start: number; p25: number; median: number; p75: number };
  /** the day its last blocker is projected to finish — so the horizontal GAP
   *  between one row and the next IS the dependency, and no line is drawn. */
  projectedStart: number;
  projectedFinish: number;
  blockers: string[];
  dependents: string[];
  /** past the derived bar — read positionally, never coloured */
  late: boolean;
  /** how long it has actually run, so the row can say the count rather than
   *  the word: "running 254 days · 0 of 1,341 finished jobs took that long" */
  ran: number;
  rank: number;
}

export interface GanttView {
  rows: GanttRow[];
  /** ⛔ CLOSED JOBS DO NOT BECOME ROWS. Spans from `postedAt` run past 1,100
   *  days and are undrawable at any useful scale; the closed half collapses to
   *  one line. That is what keeps a nine-job project at one to five rows. */
  closed: Brick[];
  closedLast: number | null;
  from: number;
  to: number;
  now: number;
}

export function ganttFor(bricks: Brick[]): GanttView {
  const ordered = topo(bricks);
  const closed = ordered.filter(isClosed);
  /* ⛔ `returned` IS A ROW. `Studio.tsx` excluded it from "When it lands", and
     on `BL-0208` the returned `IN-0192` blocks `CP-0122`, which blocks
     `SC-0164`, which blocks `LE-0136` — so the one job actually holding the
     project up did not appear in the list of what the project was waiting
     for. */
  const live = ordered.filter((b) => !isClosed(b));

  const finishOf = new Map<string, number>();
  const rows: GanttRow[] = [];

  live.forEach((b, i) => {
    const blockers = b.dependsOn.filter((c) => BRICK_BY_CODE[c] && !isClosed(BRICK_BY_CODE[c]));
    /* a blocker already drawn has a projected finish; one that closed is done */
    const blockerFinish = blockers
      .map((c) => finishOf.get(c) ?? NOW)
      .reduce((m, t) => Math.max(m, t), 0);

    const claimed = b.claimedAt ?? null;
    const delivered = b.deliveredAt ?? null;
    const fact = claimed ? { from: claimed, to: delivered ?? NOW } : null;

    /* ⛔ THE START TICK IS PARKED AT THE DAY ITS LAST BLOCKER IS PROJECTED TO
       FINISH. An unstarted job with no blocker starts now. */
    const start = claimed ?? Math.max(blockerFinish || NOW, NOW);
    const bracket = {
      start,
      p25: start + POOLED.p25 * DAY,
      median: start + POOLED.median * DAY,
      p75: start + POOLED.p75 * DAY,
    };
    finishOf.set(b.code, bracket.median);

    rows.push({
      brick: b, fact, bracket,
      projectedStart: start,
      projectedFinish: bracket.median,
      blockers,
      dependents: live.filter((x) => x.dependsOn.includes(b.code)).map((x) => x.code),
      /* ⛔ LATE IS POSITIONAL: the fact bar has pushed past the right-hand
         upright. The DISTANCE is the amount, so nothing has to say it. */
      /* ⛔ THE DERIVED BAR, not `bracket.p75` by coincidence. `SLIP.days` is
         whatever the selection rule picks today. */
      late: !!fact && Math.round((fact.to - fact.from) / DAY) > SLIP.days,
      ran: fact ? Math.round((fact.to - fact.from) / DAY) : 0,
      rank: i,
    });
  });

  /* ⛔ THE WINDOW IS FORWARD-LOOKING — a short way behind the present to the
     furthest projected finish. A bar starting before it is CLAMPED and its
     true figure goes in the label, never faded. */
  const back = NOW - 21 * DAY;
  const to = rows.reduce((m, r) => Math.max(m, r.bracket.p75, r.fact?.to ?? 0), NOW + 30 * DAY);
  const from = Math.min(back, ...rows.map((r) => Math.max(r.fact?.from ?? back, back)));

  return {
    rows, closed,
    closedLast: closed.length
      ? closed.reduce((m, b) => Math.max(m, b.settledAt ?? b.verifiedAt ?? b.deliveredAt ?? 0), 0) || null
      : null,
    from, to, now: NOW,
  };
}

/** how far into the window a moment sits, 0–1. Clamped, never wrapped. */
export const at = (t: number, v: GanttView) =>
  Math.max(0, Math.min(1, (t - v.from) / Math.max(1, v.to - v.from)));
