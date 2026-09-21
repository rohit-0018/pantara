/* ─── ROUND 12 · §② · THE GEO MODEL — WHAT A MEASUREMENT IS MADE OF ─────────

   ⛔ THE OBSERVATION IS THE ATOM, AND EVERYTHING ELSE IS COUNTED FROM IT.
   One execution of one exact prompt version against one engine surface in one
   market at one timestamp. Immutable. Never overwritten. A second reading is a
   second observation, which is the only reason the retest can mean anything.

   ⛔ AND THE RULE THAT DECIDES WHETHER ANY OF THIS IS HONEST: a figure on a
   screen is `mentions ÷ eligible observations`, with both numbers and the
   sample beside it. `house.ts:94` used to read

       const vis = m.id === "in" ? 0.04 : m.id === "br" ? 0.11 : 0.22 + r() * 0.5

   — a seeded random wearing the word "visibility", on the one tab whose whole
   promise is that a figure walks back to what produced it. That line is gone in
   the same commit that added the rows underneath it, because an observation
   table added BESIDE it would have shipped the walk-back and passed it on
   invented evidence, which is worse than not building it: it looks honest.

   ── THE THREE SEPARATIONS ──────────────────────────────────────────────────

   ① WHAT THE HOLDER CONTROLS · `Footprint` — pages published, schema shipped,
     distributors signed, reviews collected, athletes named. **These are ACTS.**
     A criterion may bind one. Round seventeen's rule about what a tier can buy
     has a sibling here: a job may only promise what its holder can perform.

   ② WHAT THE WORLD SAYS · `Observation` — what four engines answered, 160 times
     a market. **Nobody controls this and no criterion may bind it.** It is
     measured, reported, and it never decides whether somebody gets paid.

   ③ WHAT IS NOT KNOWN · `MeasurementType` — seven values, and five of them are
     ways of not knowing. A failure is never a zero and an estimate never wears
     a measurement's clothes. */
import type { DomainId } from "../types";

/* ── G5 · AN API RESPONSE IS NOT CHATGPT'S INTERFACE ──────────────────────

   ⛔ THEY ARE NEVER MERGED, AND THE MODEL IS WHERE THAT IS ENFORCED RATHER
   THAN REMEMBERED. The same provider and the same weights behind two different
   surfaces answer differently: a consumer surface carries a system prompt, a
   retrieval layer, a safety pass and a UI that truncates, and an API call
   carries none of them. Averaging the two produces a number that describes
   neither, and it is the single most common way a GEO figure is quietly wrong.
   Every row states all five, so a figure can always say which surfaces it
   covers — and the tab does. */
export interface EngineSurface {
  id: string;
  provider: string;
  model: string;
  surfaceType: "consumer" | "api";
  surfaceName: string;
  collectionMethod: "chat-ui" | "serp-render" | "api-call";
  /** ⛔ G4 · a surface that exposes no citations is NOT a 0% citation rate.
      This is how that distinction survives into the arithmetic. */
  exposesCitations: boolean;
  /** what one call costs, in pence — the scan's price is counted, never guessed */
  pence: number;
}

/* ── THE GOVERNED PROMPT LIST · G18 ──────────────────────────────────────

   ⛔ NOBODY WRITES A PROMPT SET PER BRAND. A set that a seller can influence is
   a number worth gaming; a set drawn from a governed list, frozen with a
   version, and read again unchanged at the retest is a useful fact. The
   held-out prompts are drawn at retest time and disclosed only after
   settlement — they are carried here so the shape exists before the retest
   needs it. */
export interface PromptSet {
  id: string;
  market: string;
  language: string;
  name: string;
  /** the list this was drawn from — never the seller, never the buyer */
  governedBy: string;
  version: string;
  frozenAt: number;
}

export type PromptIntent = "discovery" | "comparison" | "recommendation" | "attribute" | "purchase";

export interface PromptVersion {
  id: string;
  setId: string;
  /** the exact wording. A different wording is a different version, never an edit. */
  text: string;
  version: string;
  intent: PromptIntent;
  /** in the control set: read at the retest, disclosed only after settlement */
  heldOut: boolean;
}

/* ── G4 · A FAILURE IS NEVER A ZERO ───────────────────────────────────────

   ⛔ THIS IS THIS BUILD'S OWN LAW ARRIVING FROM OUTSIDE — *an empty result is a
   hypothesis, never a finding* — which is why it is right. A 503 is not
   "schema missing". A timeout is not absent. A refusal is not a negative
   answer. Only `ok` enters a denominator; everything else is reported as what
   it was, and the count of them is printed beside every figure they were kept
   out of. */
export type ObservationStatus =
  | "ok"
  | "timeout"
  | "refused"          /* the engine declined to answer */
  | "rate-limited"
  | "blocked"          /* the surface refused the collector */
  | "empty";           /* answered, said nothing usable — a hypothesis, not a finding */

export interface Observation {
  id: string;
  promptVersionId: string;
  engineSurfaceId: string;
  market: string;
  language: string;
  runDate: number;
  repeatIndex: number;
  status: ObservationStatus;
  /** the raw answer, kept whole. A summary of evidence is not evidence. */
  response: string;
  /** the domains the answer drew on */
  sources: string[];
  /** the exact links it cited, where the surface exposes them at all */
  citations: string[];
  /** every brand named, in the order the answer named them */
  brands: string[];
  /** where this business sits in that order, 1-based. null when unnamed. */
  rank: number | null;
  sentiment: "positive" | "neutral" | "negative" | null;
  /** which classifier read this answer — a figure whose classifier moved is a
      different figure, and a retest that changes classifier proves nothing */
  classifier: string;
}

/* ── G3 · EVERY DATAPOINT SAYS HOW IT IS KNOWN ────────────────────────────

   ⛔ SEVEN VALUES, AND FIVE OF THEM ARE WAYS OF NOT KNOWING. An estimate never
   renders in the styling of a measurement — `Fig` reads `type` and refuses to
   dress one as the other, and `npm run walk` fails a page that does.

     measured    counted from observations that returned
     derived     arithmetic over measured figures, nothing added
     estimated   a model stood in for rows nobody has
     inferred    read off something adjacent, not off the thing itself
     unknown     nobody has asked
     not_tested  deliberately not asked, and the reason is stated
     failed      asked, and the asking did not return */
export type MeasurementType =
  | "measured" | "derived" | "estimated" | "inferred" | "unknown" | "not_tested" | "failed";

export interface Datapoint {
  /** null whenever the type is not one that produces a number */
  value: number | null;
  type: MeasurementType;
  /** ⛔ THE THREE THINGS EVERY FIGURE ON THIS MODULE SHOWS */
  numerator: number | null;
  denominator: number | null;
  sample: number;
  /** observations that were asked for and did not return — never folded into
      the denominator, always printed beside it */
  failed: number;
  /** why it is known the way it is known, said to a person */
  why: string;
}

/* ── ① WHAT THE HOLDER CONTROLS ──────────────────────────────────────────

   ⛔ G9 FALLS OUT OF THE DATA MODEL RATHER THAN BEING BOLTED ON TOP OF IT.
   *"Ostium is cited in at least one of these 40 India prompts by 12 November"*
   asks a stranger to guarantee what four models decide to say. **Every field
   below is something a person can go and do this week**, and a criterion may
   bind one of these and nothing else. The measurement stays — it just stops
   deciding whether somebody gets paid. */
export interface Footprint {
  market: string;
  /** pages published on this market's own path, in its own language */
  localisedPages: number;
  /** product schema present and valid on those pages */
  schema: boolean;
  /** distributors named, with a page a crawler can reach */
  distributors: number;
  /** third-party reviews in the market's language */
  reviews: number;
  /** named faces in the category, in this market */
  namedAthletes: number;
}

/* ⛔ THE WEIGHTING IS A POLICY NUMBER, NOT A MEASUREMENT, and it is stated once
   so a surface can quote it and a person can argue with it — the same move
   `WORTH_PER_SEARCH` makes in `house.ts`. `raised`.

   Each term is a footprint field against what "covered" means for that field in
   this category. They sum to 1, so presence is a share and not a score with a
   made-up ceiling. */
export const PRESENCE_WEIGHT = {
  localisedPages: { w: 0.34, full: 30, label: "pages published in the market's own language" },
  schema: { w: 0.16, full: 1, label: "product schema published and valid" },
  distributors: { w: 0.22, full: 8, label: "distributors named and reachable" },
  reviews: { w: 0.18, full: 2400, label: "reviews in the market's language" },
  namedAthletes: { w: 0.10, full: 5, label: "named faces in the category" },
} as const;

/** how much of what this category rewards a business has actually done, 0–1.
    Read by the observation model AND by the surface, so the card and the rows
    cannot disagree about it. */
export function presenceOf(f: Footprint): number {
  const P = PRESENCE_WEIGHT;
  const part = (n: number, k: keyof typeof P) => P[k].w * Math.min(1, n / P[k].full);
  return Number((
    part(f.localisedPages, "localisedPages") +
    part(f.schema ? 1 : 0, "schema") +
    part(f.distributors, "distributors") +
    part(f.reviews, "reviews") +
    part(f.namedAthletes, "namedAthletes")
  ).toFixed(4));
}

/** every footprint field, with what it is worth and how far along it is — the
    rows the Analyst reads before it writes a single job */
export function footprintParts(f: Footprint) {
  const P = PRESENCE_WEIGHT;
  return ([
    ["localisedPages", f.localisedPages],
    ["schema", f.schema ? 1 : 0],
    ["distributors", f.distributors],
    ["reviews", f.reviews],
    ["namedAthletes", f.namedAthletes],
  ] as [keyof typeof P, number][]).map(([k, have]) => ({
    key: k,
    label: P[k].label,
    have,
    full: P[k].full,
    share: Math.min(1, have / P[k].full),
    worth: P[k].w,
    /** what this field contributes to presence right now, against what it could */
    got: Number((P[k].w * Math.min(1, have / P[k].full)).toFixed(4)),
    /** which field writes this work, when the Analyst writes it */
    domain: (k === "localisedPages" ? "RS" : k === "schema" ? "IT" : k === "distributors" ? "GR" : k === "reviews" ? "GR" : "GR") as DomainId,
  }));
}
