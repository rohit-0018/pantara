/* ─── ROUND 12 · §⑤ · G16–G18 · THE SECOND TICK IS THE WORLD ────────────────

   ⛔ **PANTARA'S CLAIM IS "LINKEDIN IS CLAIMS, THIS IS PROOF" — AND PROOF HAS
   MEANT TWO PEOPLE TICKING A BOX. TWO PEOPLE CAN AGREE ABOUT ANYTHING.** Here
   the second tick is the world: the same frozen prompt set, read again at the
   retest date, against a footprint that has actually changed.

   ── FOUR MARKS, AND THE THIRD ONE IS THE HONEST ONE ────────────────────────

     moved                 the forty moved further than this many answers can see
     flat                  they did not. ⚑ **A finding, not a null result** — it
                           is what stops somebody paying again for work that did
                           nothing.
     moved-with-control    ⛔ they moved AND SO DID THE TEN NOBODY WORKED ON.
                           Something outside this work moved the market.
     unreadable            too few answers came back either time to compare them

   ⛔ THE CONTROL IS THE CUT PEOPLE LEAVE OUT, AND IT IS THE ONE THAT DECIDES
   WHETHER ANY OF THIS IS EVIDENCE. Without it a retest cannot tell *we did it*
   from *the weather changed*, and it will say *we did it* every single time.

   ── G17 · WHERE THE MARK LANDS ─────────────────────────────────────────────

   ⛔ **ON THE BRICK AND ON THE ISSUER. NEVER ON THE HOLDER.** They controlled
   the pages they published; they did not control the model. Their record gets
   the act and the two ticks, like every other job — `lands` says so in the data
   rather than in a comment, and `npm run geo` G17 checks nothing else reads it.

   ── G18 · AND IT IS TERMINAL ───────────────────────────────────────────────

   ⛔ **A RETEST MARK NEVER FEEDS A PRICE, A RANKING OR STANDING.** The moment it
   does, it is a number worth gaming, and every cut above becomes theatre.
   `npm run geo` G18 greps for it: no line may read a mark beside a price, a
   standing event or a sort. */
import type { Datapoint } from "./model";
import {
  controlShareOf, trendOf, visibilityOf, RUN_AGO, type RunId,
} from "./observe";

export type RetestMark = "moved" | "flat" | "moved-with-control" | "unreadable";

export interface Retest {
  market: string;
  marketName: string;
  /** the brick whose work this reads again */
  brick: string;
  at: number;
  /** the forty that were worked on */
  measured: ReturnType<typeof trendOf>;
  /** the ten nobody worked on — and what they can and cannot see */
  control: {
    now: Datapoint; was: Datapoint; points: number; moved: boolean;
    /** the smallest move ten questions can tell from noise, in points */
    resolution: number;
    /** it moved enough to matter and not enough to be sure */
    unresolved: boolean;
  };
  mark: RetestMark;
  /** ⛔ G18 · drawn at retest time and disclosed only after settlement */
  disclosed: boolean;
  /** ⛔ G17 · the brick and the issuer. Never the holder. */
  lands: { brick: string; issuer: string };
  /** what it means, said to the person */
  line: string;
}

/* ⛔ THE CONTROL IS TEN QUESTIONS AGAINST THE MEASURED SET'S FORTY, AND THE
   FIRST THING THAT FALLS OUT OF BUILDING IT IS UNCOMFORTABLE:

   Measured on the United States retest — the forty went up 12.3 points, which
   is past what 151 answers can see. **The ten nobody worked on went up 12.8.**
   Forty observations can only resolve a move of about fifteen points, so the
   control cannot tell 12.8 from noise — and the first version of this file
   therefore printed *"the ten nobody touched did not move, so it was the work
   and not the weather."*

   # ⛔ A CONTROL THAT CANNOT RESOLVE THE RESULT IT IS POLICING IS NOT A CONTROL,
   # AND A SENTENCE THAT CLAIMS OTHERWISE IS THE EXACT THING THESE CUTS EXIST TO
   # PREVENT.

   ⚑ SO THE DESIGN SAYS ITS OWN LIMIT OUT LOUD. `resolution` is what the control
   can actually see, in points. `points` is what it actually did. A control that
   moved further than it can resolve makes the mark `moved-with-control`; a
   control that moved a LOT and still cannot resolve it does not get to claim
   the result is clean — it gets a sentence saying so. **The alternative is a
   forty-question control, which is a second full scan and doubles what a round
   costs; that is his call and not this file's.** */
export function controlReading(now: Datapoint, was: Datapoint) {
  const n1 = now.denominator ?? 0, n2 = was.denominator ?? 0;
  const p1 = now.value ?? 0, p2 = was.value ?? 0;
  const thin = n1 < 15 || n2 < 15;
  const se = thin ? 0 : Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const points = Number((p1 - p2).toFixed(4));
  const resolution = Number((2 * se * 100).toFixed(1));
  return {
    points,
    resolution,
    moved: !thin && Math.abs(points) * 100 > resolution,
    /** it moved enough to matter and not enough to be sure. The honest middle. */
    unresolved: !thin && Math.abs(points) * 100 > resolution / 2 && Math.abs(points) * 100 <= resolution,
  };
}

export function retestFor(opts: {
  market: string; marketName: string; brand: string;
  brick: string; issuer: string;
  /** when the work settled. The retest reads thirty days of the world after it. */
  settledAt: number;
  /** ⛔ G18 · the held-out set is not shown until the money has moved */
  settled: boolean;
}): Retest {
  const { market, marketName, brand } = opts;
  const measured = trendOf(market, marketName, brand);
  const now = controlShareOf(market, marketName, brand, "now" as RunId);
  const was = controlShareOf(market, marketName, brand, "prior" as RunId);
  const read = controlReading(now, was);
  const { points, moved } = read;

  const mark: RetestMark =
    measured.mark === "unreadable" ? "unreadable"
    : measured.mark === "flat" ? "flat"
    : moved ? "moved-with-control"
    : "moved";

  const pts = (v: number) => `${v >= 0 ? "up" : "down"} ${Math.abs(v * 100).toFixed(1)} points`;

  return {
    market, marketName,
    brick: opts.brick,
    at: visibilityOf(market, marketName, brand).sample > 0 ? opts.settledAt + 30 * 86_400_000 : opts.settledAt,
    measured,
    control: { now, was, points, moved, resolution: read.resolution, unresolved: read.unresolved },
    mark,
    disclosed: opts.settled,
    lands: { brick: opts.brick, issuer: opts.issuer },
    line:
      mark === "moved"
        ? read.unresolved
          /* ⛔ THE HONEST MIDDLE, AND IT IS THE ONE A SMALLER CONTROL PRODUCES
             MOST OFTEN. Saying "it was the work" here would be the claim this
             whole section exists to stop somebody making. */
          ? `The forty questions went ${pts(measured.value ?? 0)}. The ten nobody touched went ${pts(points)} as well — ten questions cannot tell that from noise, so this cannot rule out that the market moved on its own.`
          : `The forty questions went ${pts(measured.value ?? 0)} and the ten nobody touched went ${pts(points)}. It was the work and not the weather.`
      : mark === "moved-with-control"
        ? `The forty went ${pts(measured.value ?? 0)} — and so did the ten nobody touched. Something outside this work moved the market, and you cannot tell how much of it was yours.`
      : mark === "flat"
        ? `Nothing moved further than ${measured.detectable} points, which is all ${measured.sample / 2} answers can see. The work was done; the world did not answer differently.`
        : "Too few answers came back either time to compare them. Read it again before you conclude anything.",
  };
}

/** how long after settlement a retest is read. A number, stated once. */
export const RETEST_AFTER_DAYS = 30;
export const RETEST_AGO = RUN_AGO;

/* ─── G19 · WHAT IT AGGREGATES TO ────────────────────────────────────────────

   ⛔ *"Which kinds of GEO work actually move a number"* is a fact only Pantara
   can see: it needs the work, the money, the closes and the world's second
   answer in one record. **And with one settled retest it is not a fact yet.**

   ⚑ SO THIS RETURNS THE LADDER AND THE REFUSAL TOGETHER. `/consensus` already
   refuses figures it cannot source and prints the clause it refused on; a
   section that drew a conclusion from one row would be the one surface on this
   platform arguing with its own standard. */
export interface RetestLadder {
  marks: { mark: RetestMark; n: number; what: string }[];
  settled: number;
  floor: number;
  /** null once there is enough. A sentence while there is not. */
  refusal: string | null;
}

export const RETEST_FLOOR = 8;

export function ladderOf(rows: Retest[], floor = RETEST_FLOOR): RetestLadder {
  const count = (m: RetestMark) => rows.filter((r) => r.mark === m).length;
  return {
    marks: [
      { mark: "moved", n: count("moved"), what: "the questions moved further than the scan can see, and the held-out set did not" },
      { mark: "moved-with-control", n: count("moved-with-control"), what: "they moved, and so did the ten nobody worked on — the market moved, not the work" },
      { mark: "flat", n: count("flat"), what: "the work was done and the world answered the same way" },
      { mark: "unreadable", n: count("unreadable"), what: "too few answers came back either time" },
    ],
    settled: rows.length,
    floor,
    refusal: rows.length >= floor ? null
      : `${rows.length} retest${rows.length === 1 ? " has" : "s have"} settled. ${floor} is the floor for a reading, so this counts and does not conclude.`,
  };
}
