import { BRICKS , BLOCKS } from "./seed";
import { blockRoll } from "./blocks";
import { DOMAINS, NOW, DAY, JURISDICTION_NAME, DOMAIN_BY_ID } from "./taxonomy";
import type { Brick, DomainId } from "./types";

/* ── One computation ──────────────────────────────────────────────────────
   Consensus objective 7: every figure on the surface derives from this module,
   so a drawing and the sentence beside it cannot disagree. Each chart declares
   the figure it draws, in the markup, for the redundancy check.               */

export const THIN = 3;   /* a domain under three bricks reads as too thin */

/* ⛔ ROUND THREE · A REFUSAL NAMED A NUMBER THE PRODUCT DID NOT HOLD.
   `/welcome` printed "Under nine settlements a field is marked thin and left
   blank rather than given a number nobody can stand behind", and the Analyst
   says "the distribution is suppressed under nine settlements and this type has
   eleven" — and `grep -rn "= 9" src/lib/` returned NOTHING. Nine was stated
   twice in copy and enforced nowhere, while the only floor the model actually
   held was THIN = 3, which is a different question: three is the fewest rows
   that can carry a MEDIAN, nine is the fewest that can carry a DISTRIBUTION.
   Both are real. Only one was written down. Standing rule 7 — a refusal names
   its own clause — means the clause has to exist. */
export const DISTRIBUTION_FLOOR = 9;

const gbpOf = (codeOrParts: { consideration: { gbp: number }[] }) =>
  codeOrParts.consideration.reduce((s, p) => s + p.gbp, 0);

export interface DemandRow {
  domain: DomainId;
  open: number;
  fills: number;
  /** raw open:fill ratio */
  raw: number;
  /** pulled toward the market mean by a weight that falls as the sample grows */
  shrunk: number;
  n: number;
  thin: boolean;
  weight: number;
}

export function demandTemperature(): { rows: DemandRow[]; marketMean: number; k: number } {
  const K = 8;
  /* ⛔ ROUND THREE · MY OWN COMMIT MESSAGE SAID THIS GATING WAS "AT THE
     MODULE". It landed in two of the four functions it named. So Growth's card
     said "there is no market" and then printed `0.00 open per filled`, a
     days-to-taken figure and a sparkline, three routes apart — the same
     contradiction the gating exists to end, moved rather than closed.
     Measured by the round-three consensus agent. */
  const per = DOMAINS.map((d) => {
    const all = priceable(d.id) ? BRICKS.filter((b) => b.domain === d.id) : [];
    const open = all.filter((b) => b.state === "open").length;
    const fills = all.filter((b) => ["held", "delivered", "verified", "settled"].includes(b.state)).length;
    return { domain: d.id, open, fills, n: all.length, closed: !priceable(d.id) };
  });
  const totOpen = per.reduce((s, p) => s + p.open, 0);
  const totFill = per.reduce((s, p) => s + p.fills, 0);
  const marketMean = totFill === 0 ? 0 : totOpen / totFill;
  const rows: DemandRow[] = per.map((p) => {
    const raw = p.fills === 0 ? (p.open > 0 ? p.open : 0) : p.open / p.fills;
    const w = p.n / (p.n + K);
    return {
      ...p,
      raw,
      weight: w,
      shrunk: w * raw + (1 - w) * marketMean,
      thin: p.n < THIN,
    };
  });
  return { rows, marketMean, k: K };
}

export interface PriceRow {
  domain: DomainId;
  median: number;
  p25: number;
  p75: number;
  n: number;
  thin: boolean;
  /** not open yet — a different fact from "too few rows", and it must read differently */
  closed: boolean;
  low: number;
  high: number;
}

/* ⛔ ROUND NINE · A CATEGORY THAT HAS NEVER OPENED CANNOT HOLD A DISTRIBUTION.

   `/consensus/limits` printed "Why is Growth and Compliance empty? … They are
   not absent from the market; they are not open yet." And `/consensus/prices`,
   one route away, priced both: Growth £13.0k, median of 82. Compliance £51.7k,
   median of 19. The Spread drew 101 circles for two fields the tab calls empty.

   The seed settles work in categories the product says have never opened. The
   record may hold those rows; the DISTRIBUTION may not. A price is a claim
   about a market, and there is no market in a category that is not open.

   Gating here rather than at each surface has a second effect, and it is the
   one that matters more: `thin` was 0 across the whole tab, so not one of the
   four "no figure is printed" branches had ever rendered. The single constraint
   that makes this surface worth anything was asserted in prose and demonstrated
   nowhere. Two fields now demonstrate it. */
const priceable = (d: DomainId) => DOMAIN_BY_ID[d]?.open ?? false;

function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function priceReference(): PriceRow[] {
  return DOMAINS.map((d) => {
    const settled = priceable(d.id) ? BRICKS
      .filter((b) => b.domain === d.id && b.state === "settled")
      .map(gbpOf)
      .sort((a, z) => a - z) : [];
    return {
      domain: d.id,
      median: Math.round(quantile(settled, 0.5)),
      p25: Math.round(quantile(settled, 0.25)),
      p75: Math.round(quantile(settled, 0.75)),
      n: settled.length,
      closed: !priceable(d.id),
      /* ⛔ TWO REFUSALS ON ONE ROW. Gating the distribution emptied the settled
         set for a closed field, which made `thin` true — so the Spread printed
         "too thin to price" AND "not open yet — no distribution" on the same
         row, the first claiming fewer than three settlements about a field
         holding 82. They are different facts and only one of them applies. */
      thin: priceable(d.id) && settled.length < THIN,
      low: settled[0] ?? 0,
      high: settled[settled.length - 1] ?? 0,
    };
  });
}

/** Comparables shown to a member before a brick is posted. Market objective 17.
    ⛔ ROUND NINE · THE SHOWN ROWS ARE CAPPED. THE COUNT IS NOT.
    This sliced to eight and every caller then counted what came back, so the
    Analyst's working trail printed "8 settled" three times in a row — a
    denominator invented by a `.slice()`. `typeSettlements` reports the real
    population; `comparables` stays the eight most recent to draw. */
/* ⛔ ROUND 15 · §M8 · THE ROW SET IS A PARAMETER, AND IT DEFAULTS TO ALL OF
   THEM. The Analyst can now be tagged in a public feed and in a room, and §10
   says it must read only the society it was tagged in — so the price it quotes
   has to come from a NARROWED set. Threading the rows through here keeps ONE
   definition of what a type settles for: an unscoped caller passes nothing and
   gets exactly what it got before, to the penny, and a scoped one gets the same
   arithmetic over fewer rows. The alternative was a second median written
   beside this one, which is how two denominators for one claim get made. */
export function typeSettlements(domain: DomainId, typeCode?: string, rows: typeof BRICKS = BRICKS) {
  return rows.filter((b) => b.state === "settled" && b.domain === domain && (!typeCode || b.typeCode === typeCode));
}

export function comparables(domain: DomainId, typeCode?: string, rows: typeof BRICKS = BRICKS) {
  return typeSettlements(domain, typeCode, rows)
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0))
    .slice(0, 8)
    .map((b) => ({ brick: b.code, gbp: gbpOf(b), at: b.settledAt!, title: b.title, holder: b.holder! }));
}

/** ⛔ THE ONE PRICE FOR A DRAFTED JOB, AND IT IS THE ONE THE REFUSAL USES.
    The Analyst priced its drafts off the whole-DOMAIN median while its working
    trail computed the refusal off the TYPE's settlements — two denominators for
    one claim — so a chip reading "PROTO · no price, 2 settled" sat twelve
    pixels above a row printing £34.9k, and the total included it. Both now read
    this. Under three settlements there is no price, which is the rule the
    surface already states. */
export function typePrice(domain: DomainId, typeCode: string, rows: typeof BRICKS = BRICKS): { gbp: number; n: number; thin: boolean } {
  const vals = typeSettlements(domain, typeCode, rows).map(gbpOf).sort((a, z) => a - z);
  return { gbp: vals.length >= THIN ? Math.round(quantile(vals, 0.5)) : 0, n: vals.length, thin: vals.length < THIN };
}

export interface VelocityRow {
  domain: DomainId;
  medianDaysToClaim: number;
  n: number;
  /** positive means the wait is lengthening */
  trend: number;
  thin: boolean;
}

export function fillVelocity(): VelocityRow[] {
  return DOMAINS.map((d) => {
    const claimed = (priceable(d.id) ? BRICKS : [])
      .filter((b) => b.domain === d.id && b.claimedAt)
      .map((b) => ({ days: (b.claimedAt! - b.postedAt) / DAY, at: b.claimedAt! }))
      .sort((a, z) => a.at - z.at);
    const days = claimed.map((c) => c.days).sort((a, z) => a - z);
    const half = Math.floor(claimed.length / 2);
    const early = claimed.slice(0, half).map((c) => c.days);
    const late = claimed.slice(half).map((c) => c.days);
    const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);
    return {
      domain: d.id,
      medianDaysToClaim: Math.round(quantile(days, 0.5) * 10) / 10,
      n: claimed.length,
      trend: Math.round((mean(late) - mean(early)) * 10) / 10,
      thin: claimed.length < THIN,
    };
  });
}

/** Unclaimed work by the jurisdiction each brick's code implies. */
export function regulatoryReach() {
  const map: Record<string, { open: number; gbp: number; domains: Set<DomainId> }> = {};
  for (const b of BRICKS) {
    if (b.state !== "open" && b.state !== "expired") continue;
    const j = b.jurisdiction;
    map[j] ??= { open: 0, gbp: 0, domains: new Set() };
    map[j].open++;
    map[j].gbp += gbpOf(b);
    map[j].domains.add(b.domain);
  }
  return Object.entries(map)
    .map(([iso, v]) => ({
      iso, name: JURISDICTION_NAME[iso] ?? iso,
      open: v.open, gbp: v.gbp, domains: [...v.domains],
    }))
    .sort((a, z) => z.open - a.open);
}

/* Consensus objective 4: print every question the record cannot answer. */
export interface Refusal { question: string; why: string; missing: string }

export function refusals(): Refusal[] {
  const noEvents = true;
  return [
    {
      question: "Which policy events moved this category?",
      why: "The record holds no dated external events to place against the demand series.",
      missing: "events table — absent",
    },
    {
      question: "Where do the people who fill these bricks actually sit?",
      why: "A member's declared jurisdiction is where they say they are. Pantara refuses to infer location from anything else, so this map draws the brick's jurisdiction and not the holder's.",
      missing: "member location — declared, never inferred",
    },
    {
      question: "Which of these categories have a conflict of interest between the two parties?",
      why: "Conflict data is not held. Reciprocal verification pairs are flagged, which is a different and narrower fact.",
      missing: "conflict register — not held",
    },
    {
      question: "What does this work cost outside Pantara?",
      why: "Every figure on this surface comes from bricks settled through the platform. A settlement conducted elsewhere is written at a lower evidence grade and is excluded from the distribution.",
      missing: "off-platform comparables — excluded by design",
    },
    {
      /* ⛔ ROUND NINE · THIS SAID "EMPTY" ABOUT TWO FIELDS THE PAGE BESIDE IT
         PRICES. Growth holds 82 settlements and Compliance 19, and
         `/consensus/prices` shows a median for both. A category that has
         "never opened" cannot hold a hundred and one settled jobs.

         The spec's bounded launch restricts OPENING a brick type — posting new
         work — and says nothing about work already settled. So the refusal is
         the one that is actually true: the price is real and the DEMAND is not
         measurable, because nothing new can be posted to measure it against. */
      question: `Why can I not post in ${DOMAINS.filter((d) => !d.open).map((d) => d.name).join(" or ")}?`,
      /* ⛔ ROUND NINE · the last clause used to read "work already settled in
         them is real and is priced above". It is no longer priced above, and
         it should never have been: a price is a claim about a market, and
         there is no market in a category nothing can be posted to. */
      why: "Bounded launch. These categories are closed to new work until their deliverables are objectively verifiable. The record holds settled rows in them and they are real; they are kept out of the distribution, because a price is a claim about a market and there is no market in a category nothing can be posted to.",
      missing: "demand in a closed category — there is nothing open to count",
    },
  ];
}

/** Demand signal shown before a brick is posted. Market objective 16. */
export function demandSignal(domain: DomainId) {
  const all = BRICKS.filter((b) => b.domain === domain);
  const open = all.filter((b) => b.state === "open");
  const v = fillVelocity().find((x) => x.domain === domain)!;
  return {
    open: open.length,
    watching: open.reduce((s, b) => s + b.watchers, 0),
    opensLast30: all.filter((b) => b.postedAt > NOW - 30 * DAY).length,
    medianDaysToClaim: v.medianDaysToClaim,
    trend: v.trend,
    thin: all.length < THIN,
    n: all.length,
  };
}

/** A dated series, computable from the log. Used by charts that declare their figure. */
/* ⛔ ROUND NINE · A WEEK WITH NO SETTLEMENTS IS NOT A WEEK AT £0.
   `quantile([])` returns 0, so every empty week was plotted on the zero floor
   and every sparkline in the product read "this price collapsed to nothing and
   spiked twice". Measured on the Consensus: ten of Capital's fourteen weeks sat
   at the floor. Four surfaces draw this function — `/`, `/wire`, `/market` and
   `/consensus` — so four surfaces were telling the same lie.

   The whole product's doctrine is that an absent measurement is stated as
   absent and never filled in. `value` is `null` for a week that settled
   nothing, and every caller draws a GAP rather than a zero. `n` was already on
   the row and every caller discarded it. */
export interface SeriesPoint { label: string; value: number | null; n: number }

export function settledSeries(domain: DomainId | null, weeks = 26): SeriesPoint[] {
  const out: SeriesPoint[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const hi = NOW - w * 7 * DAY;
    const lo = hi - 7 * DAY;
    /* a closed category has no series either — the same rule, in the third of
       the four places my commit claimed it already was */
    const rows = (domain && !priceable(domain) ? [] : BRICKS).filter(
      (b) => b.state === "settled" && b.settledAt! > lo && b.settledAt! <= hi && (!domain || b.domain === domain),
    );
    const vals = rows.map(gbpOf).sort((a, z) => a - z);
    out.push({
      label: new Date(hi).toISOString().slice(5, 10),
      value: rows.length ? Math.round(quantile(vals, 0.5)) : null,
      n: rows.length,
    });
  }
  return out;
}

/* ── THE SPREAD ───────────────────────────────────────────────────────────
   Every settled price in a field, not a summary of them. The Consensus was a
   door with nothing behind it — a surface called "What everything actually
   costs" that printed no cost — so this is the thing a person arriving there
   reaches for and could not find. */
export interface SpreadRow {
  domain: DomainId;
  points: { gbp: number; code: string; at: number }[];
  median: number;
  p25: number;
  p75: number;
  low: number;
  high: number;
  n: number;
  thin: boolean;
  closed: boolean;
}

export function spread(): { rows: SpreadRow[]; low: number; high: number } {
  const rows = DOMAINS.map((d) => {
    const pts = priceable(d.id) ? BRICKS
      .filter((b) => b.domain === d.id && b.state === "settled")
      .map((b) => ({ gbp: gbpOf(b), code: b.code, at: b.settledAt ?? b.deadline }))
      .sort((a, z) => a.gbp - z.gbp) : [];
    const vals = pts.map((p) => p.gbp);
    return {
      domain: d.id,
      points: pts,
      median: Math.round(quantile(vals, 0.5)),
      p25: Math.round(quantile(vals, 0.25)),
      p75: Math.round(quantile(vals, 0.75)),
      low: vals[0] ?? 0,
      high: vals[vals.length - 1] ?? 0,
      n: vals.length,
      thin: priceable(d.id) && vals.length < THIN,
      closed: !priceable(d.id),
    };
  }).sort((a, z) => z.median - a.median);

  const all = rows.flatMap((r) => r.points.map((p) => p.gbp)).filter((v) => v > 0);
  return { rows, low: Math.min(...all), high: Math.max(...all) };
}

/* ─── §AG7 · THE CONSENSUS FOR PROJECTS, NOT ONLY FOR JOBS ───────────────────

   A price reference answers "what does one job of this type cost". It cannot
   answer the question somebody standing in front of a decomposition actually
   has: what does a PROJECT of this size cost, how long does one take, and how
   many of them finish. Those are different quantities and the record can
   answer all three, because blocks are rows like anything else.

   The honest part is the last one. A market that reports what jobs fill for and
   never reports how many projects finish is reporting half of itself.        */

export interface BlockMarket {
  /** blocks with at least one brick, by size band */
  bands: { label: string; lo: number; hi: number; n: number; medianGbp: number; medianBricks: number; closedShare: number; thin: boolean }[];
  total: number;
  closed: number;
  stalled: number;
  /** median days from a block opening to its last brick closing. 0 where fewer
      than THIN blocks have closed — two closed projects is not a duration, and
      this surface refuses a figure it cannot stand behind everywhere else. */
  medianDays: number;
  /** how many closed blocks the duration rests on */
  closedN: number;
  /** of everything committed across live blocks, how much is paid up front */
  upfrontShare: number;
}

export function blockMarket(): BlockMarket {
  const rolls = BLOCKS.map((b) => blockRoll(b.id)!).filter(Boolean).filter((r) => r.total > 0);
  const BANDS: [string, number, number][] = [
    ["Three to four bricks", 3, 4],
    ["Five to six", 5, 6],
    ["Seven and over", 7, 999],
  ];
  const bands = BANDS.map(([label, lo, hi]) => {
    const rows = rolls.filter((r) => r.total >= lo && r.total <= hi);
    const gbps = rows.map((r) => r.gbp).sort((a, z) => a - z);
    const sizes = rows.map((r) => r.total).sort((a, z) => a - z);
    const closed = rows.filter((r) => r.state === "closed").length;
    return {
      label, lo, hi, n: rows.length,
      medianGbp: gbps.length ? gbps[Math.floor(gbps.length / 2)] : 0,
      medianBricks: sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0,
      closedShare: rows.length ? closed / rows.length : 0,
      thin: rows.length < THIN,
    };
  });
  const done = rolls.filter((r) => r.state === "closed" && r.block.closedAt);
  const spans = done.map((r) => (r.block.closedAt! - r.block.openedAt) / DAY).sort((a, z) => a - z);
  const live = rolls.filter((r) => r.state !== "closed");
  const up = live.reduce((t, r) => t + r.upfront, 0);
  const all = live.reduce((t, r) => t + r.gbp, 0);
  return {
    bands,
    total: rolls.length,
    closed: rolls.filter((r) => r.state === "closed").length,
    stalled: rolls.filter((r) => r.state === "stalled").length,
    medianDays: spans.length >= THIN ? Math.round(spans[Math.floor(spans.length / 2)]) : 0,
    closedN: spans.length,
    upfrontShare: all ? up / all : 0,
  };
}

/** Fill velocity, but for work inside a project against work that stands alone.
    A brick with three people waiting behind it does not fill like a solo one,
    and until blocks existed there was no way to ask. */
export function fillByShape(): { shape: "solo" | "block" | "waiting"; label: string; medianDays: number; n: number; thin: boolean }[] {
  const pick = (test: (b: Brick) => boolean) => {
    const days = BRICKS.filter((b) => b.claimedAt && test(b)).map((b) => (b.claimedAt! - b.postedAt) / DAY).sort((a, z) => a - z);
    return { medianDays: days.length ? Math.round(quantile(days, 0.5) * 10) / 10 : 0, n: days.length, thin: days.length < THIN };
  };
  return [
    { shape: "solo" as const, label: "Stands alone", ...pick((b) => !b.block) },
    { shape: "block" as const, label: "Inside a project", ...pick((b) => !!b.block && b.dependsOn.length === 0) },
    { shape: "waiting" as const, label: "Had something before it", ...pick((b) => b.dependsOn.length > 0) },
  ];
}
