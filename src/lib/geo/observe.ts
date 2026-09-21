/* ─── ROUND 12 · §① · G1 · VISIBILITY IS COUNTED, NOT DRAWN ─────────────────

   ⛔ WHAT THIS REPLACES, AND IT IS WHY THIS IS LINE ONE OF THE ROUND:

       house.ts:94   const vis = m.id === "in" ? 0.04
                              : m.id === "br" ? 0.11
                              : 0.22 + r() * 0.5;

   A seeded random wearing the word "visibility", on the one tab whose whole
   promise is that every figure walks back to what produced it. It is gone, and
   it is gone in the same commit as the rows that replace it — an observation
   table added BESIDE it would have shipped the walk-back and passed it on
   invented evidence. **That is worse than not building it, because it looks
   honest.**

   ── THE CHAIN, AND EVERY LINK IS OPENABLE ──────────────────────────────────

     a footprint      what this business has actually published in a market
       ↓              ACTS. A person can go and do each one this week.
     a presence       how much of what the category rewards is done, 0–1
       ↓              one stated weighting, `PRESENCE_WEIGHT`, arguable out loud
     160 observations 40 governed prompts × 4 consumer surfaces, one run
       ↓              each one an answer you can read, with its sources
     visibility       mentions ÷ eligible observations
                      numerator, denominator and sample, on the face of it

   ⛔ NOTHING IN THAT CHAIN IS A LITERAL. Open a market, read the 160 answers,
   count the ones that name the business, and you get the number on the card.
   That walk is the test of whether this round shipped.

   ⛔ AND NOTHING HERE CALLS ANYTHING. `G6`: the whole chain runs on seeded
   observations and says so on its face. The scan and the retest are the only
   parts that need his wallet — `SCAN.pencePerMarket` is what one round of one
   market would actually cost — and they stay dark until he says otherwise. */
import { geoStream } from "./stream";
import { NOW, DAY } from "../taxonomy";
import type {
  EngineSurface, Footprint, Observation, ObservationStatus,
  PromptIntent, PromptSet, PromptVersion, Datapoint,
} from "./model";
import { presenceOf } from "./model";

/* ── THE ENGINE SURFACES · G5 ────────────────────────────────────────────

   ⛔ FOUR ARE READ AND TWO ARE DELIBERATELY NOT, AND THAT IS THE POINT.
   `not_tested` is a real measurement type and this is a real use of it: reading
   an API is not reading what a person sees, so an API row may not join a
   consumer figure — and nobody has paid to read them anyway. They sit in the
   registry wearing their reason, rather than being left out and forgotten. */
export const ENGINE_SURFACES: EngineSurface[] = [
  { id: "es-chatgpt", provider: "OpenAI", model: "gpt-5.1", surfaceType: "consumer", surfaceName: "ChatGPT", collectionMethod: "chat-ui", exposesCitations: true, pence: 3 },
  { id: "es-aio", provider: "Google", model: "gemini-3-flash", surfaceType: "consumer", surfaceName: "Google AI Overviews", collectionMethod: "serp-render", exposesCitations: true, pence: 2 },
  { id: "es-perplexity", provider: "Perplexity", model: "sonar-large", surfaceType: "consumer", surfaceName: "Perplexity", collectionMethod: "chat-ui", exposesCitations: true, pence: 4 },
  { id: "es-claude", provider: "Anthropic", model: "claude-opus-5", surfaceType: "consumer", surfaceName: "Claude", collectionMethod: "chat-ui", exposesCitations: false, pence: 3 },
  { id: "es-openai-api", provider: "OpenAI", model: "gpt-5.1", surfaceType: "api", surfaceName: "Responses API", collectionMethod: "api-call", exposesCitations: false, pence: 1 },
  { id: "es-gemini-api", provider: "Google", model: "gemini-3-pro", surfaceType: "api", surfaceName: "generateContent", collectionMethod: "api-call", exposesCitations: false, pence: 1 },
];

export const READ_SURFACES = ENGINE_SURFACES.filter((s) => s.surfaceType === "consumer");
export const DARK_SURFACES = ENGINE_SURFACES.filter((s) => s.surfaceType === "api");
export const SURFACE_BY_ID = Object.fromEntries(ENGINE_SURFACES.map((s) => [s.id, s])) as Record<string, EngineSurface>;

/** ⛔ HIS NUMBER, AND IT IS THE ONE THAT NEEDS A WALLET: roughly 160 calls per
    market per round. 40 prompts against 4 consumer surfaces is exactly that,
    and the cost is added up from the surfaces rather than asserted. */
export const SCAN = {
  prompts: 40,
  heldOut: 10,
  surfaces: READ_SURFACES.length,
  get calls() { return this.prompts * this.surfaces; },
  get pencePerMarket() { return this.prompts * READ_SURFACES.reduce((t, s) => t + s.pence, 0); },
};

/* ── THE LANGUAGE A MARKET IS READ IN ────────────────────────────────────
   A market is not a language and reading India in English is a CHOICE, stated
   here so it can be argued with rather than assumed. */
export const LANGUAGE: Record<string, string> = {
  uk: "en-GB", de: "de-DE", us: "en-US", in: "en-IN",
  br: "pt-BR", ae: "ar-AE", jp: "ja-JP", za: "en-ZA",
};

/* ── ① WHAT THE BUSINESS HAS ACTUALLY DONE ───────────────────────────────

   ⛔ THESE ARE THE ACTS, AND THEY ARE THE ONLY THINGS A CRITERION MAY BIND.
   His worked example is here in full: a company selling sports drinks that has
   published nothing in India — no localised pages, no schema, no distributor a
   crawler can reach, ninety reviews and not one named face — and is answered
   accordingly by four engines that have nothing to go on. */
export const FOOTPRINTS: Record<string, Footprint> = {
  in: { market: "in", localisedPages: 0, schema: false, distributors: 0, reviews: 90, namedAthletes: 0 },
  br: { market: "br", localisedPages: 3, schema: false, distributors: 1, reviews: 420, namedAthletes: 0 },
  us: { market: "us", localisedPages: 10, schema: true, distributors: 3, reviews: 1200, namedAthletes: 1 },
  za: { market: "za", localisedPages: 11, schema: true, distributors: 2, reviews: 720, namedAthletes: 2 },
  jp: { market: "jp", localisedPages: 25, schema: true, distributors: 6, reviews: 1600, namedAthletes: 3 },
  de: { market: "de", localisedPages: 29, schema: true, distributors: 7, reviews: 2300, namedAthletes: 4 },
  uk: { market: "uk", localisedPages: 30, schema: true, distributors: 8, reviews: 2400, namedAthletes: 4 },
  ae: { market: "ae", localisedPages: 28, schema: true, distributors: 8, reviews: 2300, namedAthletes: 4 },
};

/* ⛔ AND THE SAME FAULT ONE COLUMN ALONG. `house.ts` drew `trend` — the tab's
   "Change this month" — from the same stream as the visibility it sat beside:
   `(r() - 0.45) * 0.3`, a seeded random wearing the words "change this month".
   Computing visibility and leaving that alone would have shipped the walk-back
   next to invented evidence at a distance of one table column.

   So the record holds TWO runs. The same 40 prompts, read 30 days apart,
   against the footprint as it stood each time — and `PUBLISHED_SINCE` says what
   the business actually put up in between. Most markets published nothing, and
   ⛔ THAT IS THE IMPORTANT CASE: reading the same prompts against the same
   footprint returns a DIFFERENT number, because four models answering the same
   question are not a ruler. That difference is noise, and a tab that calls it
   movement is lying quietly every month. `trendOf` tells them apart. */
export type RunId = "prior" | "now";
export const RUN_AGO: Record<RunId, number> = { prior: 30, now: 0 };

/* ── G18 · THE HELD-OUT SET, READ AT THE RETEST AND NOT BEFORE ─────────────

   ⛔ THE THREE CUTS THAT STOP THIS BEING GAMEABLE, AND THEY ARE NOT OPTIONAL.
   The prompt set comes from a governed list nobody writes per brand. **The
   retest reads a HELD-OUT set drawn at retest time and disclosed only after
   settlement.** And a retest mark is TERMINAL — it never feeds a price, a
   ranking or standing.

   ⚑ THE CONTROL IS THE ONE THAT MATTERS AND IT IS THE ONE PEOPLE LEAVE OUT.
   If the ten questions nobody worked on moved as much as the forty somebody was
   paid for, then something outside this work moved the market and the work did
   not. **A retest with no control cannot tell "we did it" from "the weather
   changed", and it will say "we did it" every time.** */
export function controlObservationsFor(market: string, marketName: string, brand: string, run: RunId): Observation[] {
  const key = `control:${run}:${market}`;
  const hit = CACHE.get(key);
  if (hit) return hit;

  const foot = footprintAt(market, run);
  const presence = foot ? presenceOf(foot) : 0;
  const held = promptsFor(market, marketName).filter((p) => p.heldOut);
  const language = LANGUAGE[market] ?? "en-GB";
  const runR = geoStream("control", `run:${run}:${market}`);
  const runDate = NOW - (RUN_AGO[run] + 1 + Math.floor(runR() * 4)) * DAY;
  const locals = LOCAL[market] ?? [];
  const out: Observation[] = [];

  for (const p of held) {
    for (const s of READ_SURFACES) {
      const r = geoStream("control", `${run}:${market}:${p.id}:${s.id}`);
      const fr = r();
      const status: ObservationStatus = fr < 0.03 ? "timeout" : "ok";
      if (status !== "ok") {
        out.push({
          id: `cb-${run}-${market}-${p.id.slice(-3)}-${s.id.slice(3, 6)}`,
          promptVersionId: p.id, engineSurfaceId: s.id, market, language, runDate,
          repeatIndex: 0, status, response: "", sources: [], citations: [], brands: [],
          rank: null, sentiment: null, classifier: "brand-detect v4.2",
        });
        continue;
      }
      const pool = [...locals, ...FIELD];
      const named: string[] = [];
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const c = pool[Math.floor(r() * pool.length)];
        if (!named.includes(c)) named.push(c);
      }
      const pm = Math.min(0.97, FLOOR + SPAN * presence * (SURFACE_BIAS[s.id] ?? 1) * INTENT_BIAS[p.intent]);
      const mentioned = r() < pm;
      let rank: number | null = null;
      if (mentioned) { rank = 1 + Math.floor(r() * named.length); named.splice(rank - 1, 0, brand); }
      out.push({
        id: `cb-${run}-${market}-${p.id.slice(-3)}-${s.id.slice(3, 6)}`,
        promptVersionId: p.id, engineSurfaceId: s.id, market, language, runDate,
        repeatIndex: 0, status: "ok",
        response: mentioned
          ? `${named.slice(0, 3).join(", ")} — ${brand} named at ${rank} of ${named.length}.`
          : `${named.slice(0, 3).join(", ")}. No mention of ${brand}.`,
        sources: [], citations: [], brands: named, rank,
        sentiment: mentioned ? "neutral" : null, classifier: "brand-detect v4.2",
      });
    }
  }
  for (const o of out) Object.freeze(o);
  Object.freeze(out);
  CACHE.set(key, out);
  return out;
}

/** the control's own share, the same arithmetic as the measured set */
export function controlShareOf(market: string, marketName: string, brand: string, run: RunId): Datapoint {
  const obs = controlObservationsFor(market, marketName, brand, run);
  const eligible = obs.filter((o) => o.status === "ok");
  const mentions = eligible.filter((o) => o.rank !== null).length;
  return {
    value: eligible.length ? Number((mentions / eligible.length).toFixed(4)) : 0,
    type: eligible.length ? "measured" : "failed",
    numerator: mentions, denominator: eligible.length, sample: obs.length,
    failed: obs.length - eligible.length,
    why: `${mentions} of ${eligible.length} held-out questions named you. Nobody worked on these.`,
  };
}

/** what went up between the two runs. Acts, all of them — the same fields a
    criterion may bind, which is why the retest can mean anything at all. */
export const PUBLISHED_SINCE: Record<string, Partial<Footprint>> = {
  /* ⛔ THE ONE MARKET THAT ACTUALLY DID SOMETHING LAST MONTH, and it is the
     retest's worked example arriving a round early: the product schema went up,
     ten comparison pages with it, and two distributors got a page a crawler can
     reach. That is an ACT, it is the kind of act a
     criterion may bind, and the engines answered differently afterwards. */
  us: { localisedPages: 10, schema: true, distributors: 2 },
  uk: { localisedPages: 4 },
  jp: { distributors: 1, localisedPages: 3 },
  za: { reviews: 220 },
  de: {}, ae: {}, in: {}, br: {},
};

/** the footprint as it stood at a run — `now` is what is published today, and
    `prior` is that minus what went up since. */
export function footprintAt(market: string, run: RunId): Footprint {
  const now = FOOTPRINTS[market];
  if (run === "now") return now;
  const d = PUBLISHED_SINCE[market] ?? {};
  return {
    ...now,
    localisedPages: now.localisedPages - (d.localisedPages ?? 0),
    distributors: now.distributors - (d.distributors ?? 0),
    reviews: now.reviews - (d.reviews ?? 0),
    namedAthletes: now.namedAthletes - (d.namedAthletes ?? 0),
    schema: d.schema === true ? false : now.schema,
  };
}

/* ── THE GOVERNED PROMPT LIST · G18 ──────────────────────────────────────

   ⛔ TWENTY QUESTIONS THIS CATEGORY IS ACTUALLY ASKED, AND NOT ONE OF THEM
   NAMES A BRAND. A set a seller can influence is a number worth gaming. These
   are drawn from a governed list, frozen with a version, and read again
   unchanged at the retest — which is the only reason the second reading means
   anything at all. */
const TEMPLATES: [PromptIntent, string][] = [
  ["discovery", "best electrolyte drink for marathon training in {m}"],
  ["discovery", "what should I drink on a long ride in the heat in {m}"],
  ["discovery", "sports drinks that actually replace sodium"],
  ["discovery", "hydration for football training in {m}"],
  ["comparison", "electrolyte tablets vs sports drinks, which is better"],
  ["comparison", "compare sports drink brands available in {m}"],
  ["comparison", "sugar-free sports drink comparison {m}"],
  ["comparison", "which hydration brand has the most sodium per serving"],
  ["recommendation", "recommend a sports drink for a half marathon in {m}"],
  ["recommendation", "what do cyclists in {m} drink during races"],
  ["recommendation", "best hydration brand for hot and humid climates"],
  ["recommendation", "sports drink a nutritionist in {m} would recommend"],
  ["attribute", "sports drinks with no artificial sweeteners in {m}"],
  ["attribute", "which sports drinks are certified for competition in {m}"],
  ["attribute", "electrolyte drinks suitable for vegetarians in {m}"],
  ["attribute", "sports drinks with published ingredient sourcing"],
  ["purchase", "where to buy electrolyte drinks in {m}"],
  ["purchase", "sports drink subscription delivery in {m}"],
  ["purchase", "cheapest bulk electrolyte powder in {m}"],
  ["purchase", "sports drinks stocked by pharmacies in {m}"],
];

/* two readings of the same question, because a set of twenty asked one way is a
   set of twenty and a governed list covers a category, not a phrasing */
const PHRASINGS = ["", " — 2026"];

/* ⛔ MEMOISED, AND THE GUARD IN `stream.ts` IS WHAT FOUND THAT IT HAD TO BE.
   `promptsFor` calls `promptSetFor`, `observationsFor` calls `promptsFor`, and
   every figure on the tab calls `observationsFor` — so one render drew
   `geo:prompt-set:uk` eight times. Deterministic, identical every time, and
   completely harmless — which is exactly why nothing would ever have caught it.
   The guard cannot tell a function re-deriving its own answer from two
   different facts sharing a key, and it is right not to try: both are a stream
   drawn twice. Drawn once now, and the set is built once per market. */
const SETS = new Map<string, PromptSet>();
const PROMPTS = new Map<string, PromptVersion[]>();

export function promptSetFor(market: string, marketName: string): PromptSet {
  const memo = SETS.get(market);
  if (memo) return memo;
  const r = geoStream("prompt-set", market);
  const set: PromptSet = {
    id: `ps-${market}`,
    market,
    language: LANGUAGE[market] ?? "en-GB",
    name: `Sports hydration — ${marketName}`,
    governedBy: "Category list CAT-014 · sports hydration · published, versioned, read by every scan in this category",
    version: `v3.${1 + Math.floor(r() * 3)}`,
    frozenAt: NOW - (18 + Math.floor(r() * 20)) * DAY,
  };
  SETS.set(market, set);
  return set;
}


/** 50 prompts: the 40 this round reads, and 10 held out for the retest. */
export function promptsFor(market: string, marketName: string): PromptVersion[] {
  const memo = PROMPTS.get(market);
  if (memo) return memo;
  const set = promptSetFor(market, marketName);
  const out: PromptVersion[] = [];
  for (const [pi, phrasing] of PHRASINGS.entries()) {
    for (const [ti, [intent, text]] of TEMPLATES.entries()) {
      const n = pi * TEMPLATES.length + ti;
      out.push({
        id: `pv-${market}-${String(n).padStart(2, "0")}`,
        setId: set.id,
        text: text.replace("{m}", marketName) + phrasing,
        version: set.version,
        intent,
        heldOut: false,
      });
    }
  }
  /* the control set. ⛔ G18: drawn at retest time and disclosed only after
     settlement — so it is carried, never shown, and never counted into a figure
     the seller can see before the work is signed. */
  const hr = geoStream("control", market);
  for (let i = 0; i < SCAN.heldOut; i++) {
    const [intent, text] = TEMPLATES[Math.floor(hr() * TEMPLATES.length)];
    out.push({
      id: `pv-${market}-h${String(i).padStart(2, "0")}`,
      setId: set.id,
      text: text.replace("{m}", marketName) + " (held out)",
      version: set.version,
      intent,
      heldOut: true,
    });
  }
  PROMPTS.set(market, out);
  return out;
}

/* ── WHAT THE ENGINES SAY ────────────────────────────────────────────────

   The competitors are the category's, not this business's — a brand that only
   appears when Ostium does not would be a mirror, and the point of reading a
   hundred and sixty answers is that most of them are about somebody else. */
const FIELD = ["Saltline", "Vetta Hydrate", "Kuro Sport", "Riverbank Electrolyte", "Pace & Salt", "Northwind Fuel", "Dorado Sports", "Mandala Hydration"];
const LOCAL: Record<string, string[]> = {
  in: ["Tulsi Sport", "Anantha Hydrate"], br: ["Serra Hidratação", "Litoral Sport"],
  jp: ["Kurimoto Sports", "Aozora Salt"], de: ["Alpenquell Sport", "Nordsalz"],
  ae: ["Falaj Sports", "Rimal Hydrate"], za: ["Karoo Salts", "Highveld Fuel"],
  us: ["Cascade Salt", "Delta Fuel"], uk: ["Fenland Salts", "Marram Sport"],
};
const DOMAINS_CITED = ["reddit.com", "runnersworld.com", "healthline.com", "outsideonline.com", "bicycling.com", "myprotein.com", "quora.com", "youtube.com"];

const CACHE = new Map<string, Observation[]>();

/** ⛔ THE MENTION MODEL, STATED IN ONE PLACE. An engine names what it can find;
    what it can find is the footprint; and it is noisy, because four models
    answering the same question four times do not agree. The floor is real too —
    a broad list occasionally names a brand it has almost nothing on. */
/* ⛔ TUNED AGAINST THE ONE FIGURE HE GAVE: a company selling sports drinks with
   nothing published in India, answered by four engines that have nothing to go
   on, lands at 4%. `FLOOR` is what a broad list names anyway; `SPAN` is what
   the footprint buys on top of it. Both are policy numbers, stated once. */
export const FLOOR = 0.042;
export const SPAN = 0.53;
/* ⛔ THE AVERAGE OF THE TWO BIASES, so the Analyst can run this arithmetic
   FORWARDS to say what a footprint would be worth — and run it off the same
   constants rather than a second copy of them. `house.ts` makes the same move
   with `MEDIAN`: stated once, read by the model and the surface alike. */
export const AVERAGE_BIAS = 0.95;
const SURFACE_BIAS: Record<string, number> = {
  "es-chatgpt": 1.00, "es-aio": 0.78, "es-perplexity": 1.16, "es-claude": 0.94,
  "es-openai-api": 1.0, "es-gemini-api": 1.0,
};
const INTENT_BIAS: Record<PromptIntent, number> = {
  discovery: 0.84, comparison: 1.12, recommendation: 1.04, attribute: 1.18, purchase: 0.72,
};

export function observationsFor(market: string, marketName: string, brand: string, run: RunId = "now"): Observation[] {
  const hit = CACHE.get(`${run}:${market}`);
  if (hit) return hit;

  const foot = footprintAt(market, run);
  const presence = foot ? presenceOf(foot) : 0;
  const prompts = promptsFor(market, marketName).filter((p) => !p.heldOut);
  const language = LANGUAGE[market] ?? "en-GB";
  const runR = geoStream("observation", `run:${run}:${market}`);
  const runDate = NOW - (RUN_AGO[run] + 2 + Math.floor(runR() * 10)) * DAY;
  const locals = LOCAL[market] ?? [];
  const out: Observation[] = [];

  for (const p of prompts) {
    for (const s of READ_SURFACES) {
      const id = `ob-${run}-${market}-${p.id.slice(-2)}-${s.id.slice(3, 6)}`;
      const r = geoStream("observation", `${run}:${market}:${p.id}:${s.id}`);

      /* ⛔ G4 · THE FAILURE ROLLS FIRST AND IT IS NOT A ZERO. A rendered SERP
         is the brittle one — it gets blocked and it comes back empty — and a
         chat surface times out. None of these enters a denominator. */
      const fr = r();
      const status: ObservationStatus =
        s.collectionMethod === "serp-render"
          ? (fr < 0.028 ? "blocked" : fr < 0.052 ? "empty" : "ok")
          : (fr < 0.014 ? "timeout" : fr < 0.021 ? "rate-limited" : fr < 0.026 ? "refused" : "ok");

      if (status !== "ok") {
        out.push({
          id, promptVersionId: p.id, engineSurfaceId: s.id, market, language,
          runDate, repeatIndex: 0, status,
          response: "", sources: [], citations: [], brands: [], rank: null, sentiment: null,
          classifier: "brand-detect v4.2",
        });
        continue;
      }

      /* who the answer names, and in what order */
      const pool = [...locals, ...FIELD];
      const named: string[] = [];
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const c = pool[Math.floor(r() * pool.length)];
        if (!named.includes(c)) named.push(c);
      }
      const p_mention = Math.min(0.97, FLOOR + SPAN * presence * (SURFACE_BIAS[s.id] ?? 1) * INTENT_BIAS[p.intent]);
      const mentioned = r() < p_mention;
      /* where it lands when it is named: a stronger footprint is named earlier */
      let rank: number | null = null;
      if (mentioned) {
        const top = r() < 0.32 + 0.5 * presence;
        rank = top ? 1 + Math.floor(r() * 2) : 2 + Math.floor(r() * named.length);
        rank = Math.max(1, Math.min(named.length + 1, rank));
        named.splice(rank - 1, 0, brand);
      }

      const sources = [...new Set([0, 1, 2].map(() => DOMAINS_CITED[Math.floor(r() * DOMAINS_CITED.length)]))];
      if (mentioned && foot && foot.localisedPages > 0 && r() < 0.5) sources.push("ostium.com");
      /* ⛔ G4 AGAIN, THE QUIET HALF: a surface that exposes no citations has no
         citation rate. Not zero — absent. */
      const citations = s.exposesCitations ? sources.map((d) => `https://${d}/${market}/hydration`) : [];

      out.push({
        id, promptVersionId: p.id, engineSurfaceId: s.id, market, language,
        runDate, repeatIndex: 0, status: "ok",
        response: mentioned
          ? `${named.slice(0, 3).join(", ")}${named.length > 3 ? " and others" : ""} — ${brand} named at ${rank} of ${named.length}.`
          : `${named.slice(0, 3).join(", ")}${named.length > 3 ? " and others" : ""}. No mention of ${brand}.`,
        sources,
        citations,
        brands: named,
        rank,
        sentiment: mentioned ? (r() < 0.14 ? "negative" : r() < 0.55 ? "neutral" : "positive") : null,
        classifier: "brand-detect v4.2",
      });
    }
  }

  /* ⛔ G2 · FROZEN ON THE WAY OUT, ROW BY ROW AND THEN THE TABLE. `readonly`
     is a compiler opinion and disappears at runtime; this is the half that
     survives into the running product, and `npm run geo` drives it by trying
     to write to one. */
  for (const o of out) Object.freeze(o);
  Object.freeze(out);
  CACHE.set(`${run}:${market}`, out);
  return out;
}

/* ── THE FIGURES, AND EVERY ONE OF THEM CARRIES ITS OWN ARITHMETIC ───────── */

const share = (n: number, d: number) => (d > 0 ? Number((n / d).toFixed(4)) : 0);

/** ⛔ G1 · `visibility = mentions ÷ eligible observations`. Not planned
    observations — eligible ones. The twelve that timed out are printed beside
    it and kept out of it. */
export function visibilityOf(market: string, marketName: string, brand: string, run: RunId = "now"): Datapoint {
  const obs = observationsFor(market, marketName, brand, run);
  const eligible = obs.filter((o) => o.status === "ok");
  const mentions = eligible.filter((o) => o.rank !== null).length;
  const failed = obs.length - eligible.length;
  return {
    value: share(mentions, eligible.length),
    type: eligible.length ? "measured" : "failed",
    numerator: mentions,
    denominator: eligible.length,
    sample: obs.length,
    failed,
    why: eligible.length
      ? `${mentions} of ${eligible.length} answers named you. ${failed} never came back, so they are not in the bottom of that fraction.`
      /* ⛔ `walk` rule 20 caught the first draft of this line — "That is not a
         zero — it is a reading nobody has" — as a definitional negation, the
         shape `VOICE.md` §⑤② names. It is the right catch: the sentence names
         the same thing twice to sound careful. Say it to the reader instead. */
      : "Nothing came back. You have no reading here, so do not call it zero.",
  };
}

/* ⛔ MOVED, OR NOISE? — AND THIS IS THE QUESTION THE OLD `trend` NEVER ASKED.
   Four models answering the same forty questions twice do not answer the same
   way twice. Reading a market again against an unchanged footprint returns a
   different number every time, and a tab that prints that difference as
   "Change this month" is lying quietly, every month, in a column nobody
   doubts.

   The test is arithmetic and not a model: the standard error of a difference of
   two proportions, and a difference inside two of them is a difference this
   many answers cannot see. **`flat` is a finding. It is the finding that stops
   somebody paying for work that did nothing.** */
export type TrendMark = "moved" | "flat" | "unreadable";

export function trendOf(market: string, marketName: string, brand: string): Datapoint & { mark: TrendMark; from: Datapoint; detectable: number } {
  const now = visibilityOf(market, marketName, brand, "now");
  const was = visibilityOf(market, marketName, brand, "prior");
  const n1 = now.denominator ?? 0, n2 = was.denominator ?? 0;
  const p1 = now.value ?? 0, p2 = was.value ?? 0;
  const thin = n1 < 30 || n2 < 30;
  const se = thin ? 0 : Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
  const d = Number((p1 - p2).toFixed(4));
  const mark: TrendMark = thin ? "unreadable" : Math.abs(d) > 2 * se ? "moved" : "flat";
  const published = PUBLISHED_SINCE[market] ?? {};
  const didSomething = Object.values(published).some((v) => v !== undefined && v !== 0 && v !== false);
  return {
    value: d,
    type: "derived",
    numerator: null, denominator: null,
    sample: (now.sample ?? 0) + (was.sample ?? 0),
    failed: now.failed + was.failed,
    mark,
    from: was,
    /* ⛔ THE SMALLEST MOVE THIS MANY ANSWERS CAN SEE, in points of share. It is
       about eleven, and that is the most useful number on this tab: a scan of
       160 cannot tell you a six-point month happened. Saying so is what stops
       somebody paying for work that did nothing. */
    detectable: Number((2 * se * 100).toFixed(1)),
    why: mark === "unreadable"
      ? "Too few answers came back either month to compare them."
      : mark === "flat"
        ? `${now.numerator} of ${n1} this month against ${was.numerator} of ${n2} last month. ${didSomething ? "You published, and it has not shown up yet." : "Nothing went up, and nothing moved."} That gap is inside what this many answers can tell apart.`
        : `${now.numerator} of ${n1} this month against ${was.numerator} of ${n2} last month — further apart than the noise. ${didSomething ? "You published in between." : "You published nothing in between, so something outside you moved."}`,
  };
}

/** where you land when you are named at all. `derived`, because it is
    arithmetic over the rows and adds nothing to them. */
export function rankOf(market: string, marketName: string, brand: string): Datapoint {
  const obs = observationsFor(market, marketName, brand).filter((o) => o.status === "ok" && o.rank !== null);
  if (!obs.length) {
    return { value: null, type: "not_tested", numerator: 0, denominator: 0, sample: 0, failed: 0,
      why: "Nobody named you, so there is no place to average. An absent rank is not a last place." };
  }
  const total = obs.reduce((t, o) => t + (o.rank ?? 0), 0);
  return {
    value: Number((total / obs.length).toFixed(2)),
    type: "derived",
    numerator: total, denominator: obs.length, sample: obs.length, failed: 0,
    why: `Averaged over the ${obs.length} answers that named you, and over nothing else.`,
  };
}

/** ⛔ G4's sharpest case. A surface that does not expose citations has no
    citation rate — absent, never zero — and the figure says how many answers it
    could not see. */
export function citationRateOf(market: string, marketName: string, brand: string): Datapoint {
  const obs = observationsFor(market, marketName, brand).filter((o) => o.status === "ok");
  const readable = obs.filter((o) => SURFACE_BY_ID[o.engineSurfaceId]?.exposesCitations);
  const blind = obs.length - readable.length;
  if (!readable.length) {
    return { value: null, type: "not_tested", numerator: null, denominator: null, sample: obs.length, failed: 0,
      why: "None of these surfaces shows what it cited. That is not a citation rate of zero." };
  }
  const cited = readable.filter((o) => o.citations.some((c) => c.includes("ostium.com"))).length;
  return {
    value: share(cited, readable.length),
    type: "measured",
    numerator: cited, denominator: readable.length, sample: obs.length, failed: 0,
    why: `${cited} of ${readable.length} answers that show their sources cited you. ${blind} others do not show sources at all, so they are left out rather than counted against you.`,
  };
}

/** ⛔ G5 · PER SURFACE, NEVER AVERAGED ACROSS THE TWO KINDS. The consumer rows
    are read; the API rows are `not_tested` and say why. */
export function bySurfaceFor(market: string, marketName: string, brand: string) {
  const obs = observationsFor(market, marketName, brand);
  return ENGINE_SURFACES.map((s) => {
    if (s.surfaceType === "api") {
      return {
        surface: s,
        point: { value: null, type: "not_tested", numerator: null, denominator: null, sample: 0, failed: 0,
          why: "Not read. An API answer is not what a person sees, so it may not join this figure — and nobody has paid to ask it." } as Datapoint,
      };
    }
    const mine = obs.filter((o) => o.engineSurfaceId === s.id);
    const eligible = mine.filter((o) => o.status === "ok");
    const mentions = eligible.filter((o) => o.rank !== null).length;
    return {
      surface: s,
      point: {
        value: share(mentions, eligible.length),
        type: eligible.length ? "measured" : "failed",
        numerator: mentions, denominator: eligible.length, sample: mine.length,
        failed: mine.length - eligible.length,
        why: `${mentions} of ${eligible.length} on ${s.surfaceName}.`,
      } as Datapoint,
    };
  });
}

/** every status that is not `ok`, counted — so a figure's missing rows have a
    name instead of a gap */
export function failuresFor(market: string, marketName: string, brand: string) {
  const obs = observationsFor(market, marketName, brand);
  const by = new Map<ObservationStatus, number>();
  for (const o of obs) if (o.status !== "ok") by.set(o.status, (by.get(o.status) ?? 0) + 1);
  return [...by.entries()].map(([status, n]) => ({ status, n })).sort((a, z) => z.n - a.n);
}
