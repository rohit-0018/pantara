/* ─── ROUND 12 · §③ · G7 · THE ANALYST'S PASS ────────────────────────────────

   ⛔ A GAP BECOMES A BLOCK WITH ORDERED BRICKS, AND EVERY PRICE COMES OFF THE
   REGISTRY'S SETTLED MEDIANS. What it replaces is six literals:

       { t: `Athlete partnerships in ${m.name}, four signed`, gbp: 46_000 }

   Six numbers typed into `house.ts`, in a file whose opening comment reads
   NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT — and the tab printed them
   beside a refusal that computed cost-per-search off them. Every price below is
   `typePrice(domain, typeCode)`: the median of what that registry type has
   actually settled at, with the number of rows it stands on.

   ── WHAT IT READS, AND IT IS NOT THE VISIBILITY NUMBER ─────────────────────

   ⛔ THE ANALYST DOES NOT WRITE WORK AGAINST A PERCENTAGE. It writes work
   against a FOOTPRINT — pages published, schema shipped, distributors signed,
   reviews collected, faces named — because those are the only things a person
   can go and do. The percentage is what happens afterwards, and nobody controls
   it. **`G9` is not a rule bolted on top of this; it is the only thing this
   function can produce**, because a footprint field is all it ever looks at.

   ── THE ORDER IS A MECHANISM, NOT A PREFERENCE ─────────────────────────────

   Pages first: an engine cannot name what it cannot read, and there has to be
   something to read. Schema next, on those pages, so what is there can be
   parsed. Then the distribution work, which points at both. **That order is why
   this is a block and not four postings — posting them loose loses the order,
   and the order is the part nobody can reconstruct afterwards.**

   ⚑ AND ONE OF THEM HAS NO REGISTRY TYPE. Product schema is not any of the
   forty-three rows in `taxonomy.ts`, and the honest answer is to say so rather
   than to file it under the nearest thing: `typeCode: null`. That brick has no
   settled comparables, so the Clerk cannot price it from the record — which is
   `G8`'s second check doing its job on this module's first day. ⛔ *I checked
   whether to mint a registry row for it and the answer was no: `seed.ts` picks
   a brick's type with `inDomain[(i * 7 + 3) % inDomain.length]`, so adding one
   row to a domain re-rolls every archived brick in it. `npm run seed` would
   have named it; not touching the shared table is better than being told.* */
import type { DomainId } from "../types";
import type { Datapoint, Footprint } from "./model";
import { PRESENCE_WEIGHT, presenceOf, footprintParts } from "./model";
import { FOOTPRINTS, FLOOR, SPAN, AVERAGE_BIAS } from "./observe";

/* ⛔ THE PRICER IS HANDED IN, NOT IMPORTED. `typePrice` lives in `consensus.ts`,
   which reads `BRICKS` from `seed.ts` — so importing it here would put
   `seed → geo/analyst → consensus → seed` in the graph, and this round's whole
   subject is what a load-bearing import order costs. The caller passes the
   function; `house.ts` passes `typePrice` and `seed.ts` passes its own median
   over the bricks it has just finished building. */
export type Pricer = (domain: DomainId, typeCode: string) => { gbp: number; n: number; thin: boolean };

export type FootField = keyof typeof PRESENCE_WEIGHT;

/* ⛔ THE ACT, PER FOOTPRINT FIELD. Each line is something a person does this
   week and can prove they did. Not one of them mentions a model.

   ⚑ THE TITLE TAKES THE DELTA AND THE CRITERION TAKES THE END STATE, and that
   is deliberate: the title is the work somebody is being asked to do — *19 more
   pages* — and the criterion is what anybody can check afterwards without
   knowing where it started — *30 pages are published and return 200*. A
   criterion written as a delta needs a witness to the starting count. */
const WORK: Record<FootField, {
  domain: DomainId;
  /** null where no registry type fits. The Analyst says so; it does not file it under the nearest thing. */
  typeCode: string | null;
  title: (n: number, market: string, language: string) => string;
  /** ⛔ G9 · the criterion, and it is an ACT THE HOLDER CONTROLS */
  criterion: (n: number, market: string, language: string) => string;
  /** what makes it a job rather than a note */
  why: (f: Footprint, market: string) => string;
}> = {
  localisedPages: {
    domain: "GR", typeCode: "GRO.CONTENT",
    title: (n, m) => `${n} more comparison pages for ${m}, published and crawlable`,
    criterion: (n, m, l) => `${n} comparison pages are published in ${l} on the ${m} path and return 200 to a crawler.`,
    why: (f, m) => `${f.localisedPages} pages exist for ${m} today.`,
  },
  schema: {
    domain: "FE", typeCode: null,
    title: (_n, m) => `Product schema published and valid across ${m}`,
    criterion: (_n, m) => `Product schema is present on every ${m} product page and passes the validator with no errors.`,
    why: (_f, m) => `Nothing on the ${m} pages tells a parser what is being sold.`,
  },
  distributors: {
    domain: "GR", typeCode: "GRO.DIST",
    title: (n, m) => `${n} more distributors in ${m}, each with a page a crawler can reach`,
    criterion: (n, m) => `${n} named distributors in ${m} each have a live stockist page that resolves and names the product.`,
    why: (f, m) => `${f.distributors} distributors in ${m} are reachable on the record.`,
  },
  reviews: {
    domain: "GR", typeCode: "GRO.DIST",
    title: (n, m, l) => `${n.toLocaleString("en-GB")} more reviews in ${l}, collected and published`,
    criterion: (n, _m, l) => `${n.toLocaleString("en-GB")} third-party reviews in ${l} are live and independently retrievable.`,
    why: (f, m) => `${f.reviews.toLocaleString("en-GB")} reviews exist in the ${m} language today.`,
  },
  namedAthletes: {
    domain: "GR", typeCode: "GRO.DIST",
    title: (n, m) => `${n} more named faces in ${m}, signed and announced`,
    criterion: (n, m) => `${n} athletes in ${m} have signed and each announcement is published and dated.`,
    why: (f, m) => `No named face in ${m} on ${f.namedAthletes === 0 ? "any" : "most"} of the category's own pages.`,
  },
};

/** ⛔ THE ONE LINE A MARKET'S SCAN WRITES FIRST, with no price and no verdict.
    `seed.ts` uses this to place the brick he has already signed — the same
    words the Analyst would write, so the record and the proposal cannot
    describe the same job differently. */
export function firstLineFor(market: string, marketName: string, language: string) {
  const foot = FOOTPRINTS[market];
  if (!foot) return null;
  const spec = WORK.localisedPages;
  const full = PRESENCE_WEIGHT.localisedPages.full;
  return {
    field: "localisedPages" as FootField,
    domain: spec.domain,
    typeCode: spec.typeCode!,
    title: spec.title(full - foot.localisedPages, marketName, language),
    criterion: spec.criterion(full, marketName, language),
    why: spec.why(foot, marketName),
  };
}

/* ⛔ PAGES, THEN SCHEMA ON THEM, THEN WHAT POINTS AT BOTH. The order is the
   mechanism and it is stated once. */
const ORDER: FootField[] = ["localisedPages", "schema", "distributors", "reviews", "namedAthletes"];

/** a field is worth writing work against when it is short of what this category
    rewards. ⛔ 0.8 is a policy number, stated once — a field already four-fifths
    covered is not where the next pound goes. */
export const COVERED = 0.8;

/** ⛔ THE PRESENCE THAT WOULD PUT THIS BUSINESS AT THE MEDIAN, RUN BACKWARDS
    THROUGH THE SAME ARITHMETIC THE OBSERVATIONS COME OUT OF.
    `visibility ≈ FLOOR + SPAN × presence × bias`, so the presence that lands on
    the median is `(median − FLOOR) ÷ (SPAN × bias)`. ⚑ The target is the MEDIAN
    and not total coverage, because the tab's whole subject is the wall at the
    median and `shortfall()` is already defined as what reaching it recovers.
    A proposal that drove every field to full would cost the same in every
    market and would be a template wearing a reading's clothes. */
export const presenceForMedian = (median: number) =>
  Math.min(1, Math.max(0, (median - FLOOR) / (SPAN * AVERAGE_BIAS)));

export interface ProposedBrick {
  code: string;
  field: FootField;
  title: string;
  domain: DomainId;
  /** null when nothing in the registry fits. The Clerk reads this. */
  typeCode: string | null;
  /** ⛔ the settled median, and how many rows it stands on. Never a literal. */
  price: { gbp: number; n: number; thin: boolean };
  /** ⛔ G9 · what the holder must do. An act, never a number a model decides. */
  criterion: string;
  why: string;
  /** what this moves the footprint field from and to */
  moves: { field: FootField; from: number; to: number };
  /** draft codes that must close first */
  after: string[];
}

export interface Proposal {
  market: string;
  marketName: string;
  blockName: string;
  objective: string;
  bricks: ProposedBrick[];
  totalGbp: number;
  presenceNow: number;
  presenceAfter: number;
  /** ⛔ WHAT THIS WOULD DO TO THE READING, AND IT IS AN `estimated` FIGURE.
      A model stood in for rows nobody has, so `GeoFig` renders it under a
      dotted rule with the word on it, and it can never wear a measurement's
      clothes. This is the one place in the product that produces an estimate,
      and it is the reason `G3`'s second sentence needed a component. */
  expected: Datapoint;
}

/** the footprint this business would have if every brick below closed */
function after(f: Footprint, bricks: ProposedBrick[]): Footprint {
  const out = { ...f };
  for (const b of bricks) {
    if (b.field === "schema") out.schema = true;
    else (out[b.field] as number) = b.moves.to;
  }
  return out;
}

export function proposalFor(market: string, marketName: string, language: string, median: number, typePrice: Pricer): Proposal | null {
  const foot = FOOTPRINTS[market];
  if (!foot) return null;
  const parts = new Map(footprintParts(foot).map((p) => [p.key as FootField, p]));
  const presenceNow = presenceOf(foot);
  const need = Math.max(0, presenceForMedian(median) - presenceNow);
  if (need <= 0) return null;

  /* ⛔ CHEAPEST PRESENCE FIRST, AND A LINE THE REGISTRY CANNOT PRICE GOES LAST.
     A brick with no settled type has no price, and a price nobody can check is
     not a cheap price — ranking it first because its cost reads as zero is how
     a machine talks itself into the work it knows least about. */
  const candidates = ORDER
    .map((field) => {
      const part = parts.get(field)!;
      const spec = WORK[field];
      const price = spec.typeCode ? typePrice(spec.domain, spec.typeCode) : { gbp: 0, n: 0, thin: true };
      return { field, part, spec, price, gain: part.worth - part.got };
    })
    .filter((c) => c.part.share < COVERED && c.gain > 0)
    .sort((a, z) => {
      if (!a.price.gbp !== !z.price.gbp) return a.price.gbp ? -1 : 1;
      return (a.price.gbp / a.gain) - (z.price.gbp / z.gain);
    });

  const taken: typeof candidates = [];
  let got = 0;
  for (const c of candidates) {
    if (got >= need) break;
    taken.push(c);
    got += c.gain;
  }
  /* ⛔ A LINE THE MECHANISM REQUIRES COMES WITH THE LINE THAT REQUIRES IT, and
     this is not a preference. Thirty pages a parser cannot read is thirty pages:
     publishing them and leaving the schema off is paying for a shelf and not
     putting anything on it. The first pass ranked schema last — it has no
     registry type and therefore no price, and an unpriced line cannot be ranked
     on price — and the arithmetic then dropped the one structural prerequisite
     from every proposal. **Cheapest-first is how the list is CHOSEN; it is not
     allowed to break what the list is FOR.** */
  const pages = taken.find((c) => c.field === "localisedPages");
  const schema = candidates.find((c) => c.field === "schema");
  if (pages && schema && !taken.includes(schema)) taken.push(schema);
  if (!taken.length) return null;

  /* selected on price, SEQUENCED on the mechanism: pages have to exist before
     anything can be read on them or point at them */
  taken.sort((a, z) => ORDER.indexOf(a.field) - ORDER.indexOf(z.field));

  const bricks: ProposedBrick[] = [];
  for (const [i, c] of taken.entries()) {
    const target = PRESENCE_WEIGHT[c.field].full;
    const pagesBrick = bricks.find((b) => b.field === "localisedPages");
    bricks.push({
      code: `GX-${market.toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
      field: c.field,
      title: c.spec.title(target - c.part.have, marketName, language),
      domain: c.spec.domain,
      typeCode: c.spec.typeCode,
      price: c.price,
      criterion: c.spec.criterion(target, marketName, language),
      why: c.spec.why(foot, marketName),
      moves: { field: c.field, from: c.part.have, to: target },
      after: c.field === "localisedPages" || !pagesBrick ? [] : [pagesBrick.code],
    });
  }

  const presenceAfter = presenceOf(after(foot, bricks));
  /* the same arithmetic the observation model draws from, run forwards. It is
     an estimate and it says so: the rows behind it do not exist yet. */
  const est = Math.min(0.97, FLOOR + SPAN * presenceAfter * AVERAGE_BIAS);

  return {
    market, marketName,
    blockName: `Be findable in ${marketName}`,
    objective: `Publish what an engine can read in ${marketName}, then point the market at it.`,
    bricks,
    totalGbp: bricks.reduce((t, b) => t + b.price.gbp, 0),
    presenceNow,
    presenceAfter,
    expected: {
      value: Number(est.toFixed(4)),
      type: "estimated",
      numerator: null,
      denominator: null,
      sample: 0,
      failed: 0,
      why: `A model, not a reading: presence ${(presenceNow * 100).toFixed(0)}% to ${(presenceAfter * 100).toFixed(0)}% if every line closes. Nobody has asked the engines yet.`,
    },
  };
}
