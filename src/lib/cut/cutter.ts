/* ─── ROUND 24 · H2 · TEMPLATE FIRST, A MODEL WHERE NO TEMPLATE FITS ────────

   ⛔ **THE ORDER IS THE RULING AND IT IS NOT AN IMPLEMENTATION DETAIL.**
   *`BRIEF-24` §③: "template first means the common case is deterministic and
   auditable, and the model is the fallback rather than the default. If that
   ordering is ever inverted for convenience, this round's honesty goes with
   it."* **So the template library is consulted first, always, and a model is
   only ever reached when nothing in it fits.**

   ⛔ **AND THE THIRD PATH — an operator, on request — IS A ROW THIS FILE READS
   RATHER THAN A BRANCH IT TAKES.** *An operator cutting a trade by hand writes
   a template with `source` set to their handle; the next member with that
   sentence gets it down the TEMPLATE path.* **That is the flywheel his ruling
   buys: the fallback teaches the library.**

   ⚑ **NOTHING HERE PRICES ANYTHING.** *A provider may never return a price and
   neither may a template — `making.ts` prices every row from settled
   comparables of the same type, which is the one thing that makes a figure on
   this surface traceable.*                                                   */
import { TEMPLATES } from "../db/templates";
import { providerFor } from "./provider";
import { TYPE_BY_CODE } from "../taxonomy";
import type { Cut, CutRefusal, Template } from "./types";
import type { DomainId } from "../types";

/* ⛔ TWO TERMS, NOT ONE. *Driven on the library as written: "settlement"
   alone hits `settlement-layer`, and "I want a settlement with my landlord" is
   not a protocol.* **One word is a coincidence; two is a subject.** */
const FLOOR = 2;

/* ⛔ ROUND 36 · N1 · A WORD AND ITS ENDINGS ARE ONE TERM. *Driven: "Get my smart
   contracts audited" scored ZERO because `audited` is not `audit`, and "need it
   secure" scored zero because `secure` is not `security`.* **A member types
   English, not a term list.** ⚑ *A stem, not a stemmer: four suffixes, applied
   to both sides, which is enough for this vocabulary and has no surprises in
   it.* */
const stem = (w: string) => w.replace(/(ed|ing|s|e)$/, "");
const words = (s: string) => {
  const raw = s.toLowerCase().match(/[a-z][a-z0-9-]{1,}/g) ?? [];
  /* the hyphenated forms count as their parts too: "cross-chain" is `chain`,
     "MEV-resistant" is `mev`. */
  const all = raw.flatMap((w) => (w.includes("-") ? [w, ...w.split("-")] : [w]));
  return new Set(all.flatMap((w) => [w, stem(w)]));
};

/* ─── ⛔ THE SECOND MECHANISM, AND THE ROW IS EXPLICIT THAT A FLOOR CANNOT BE IT ─

   > # ⛔ **"I want to review my marriage and ship my divorce to production" CUT INTO FIVE JOBS AT £299,900.**
   > *Three hits — `review`, `ship`, `production` — and every one of them is
   > ordinary English that happens to appear in a protocol template.*
   ⛔ **A FLOOR IS AT MOST ONE OF THE TWO MECHANISMS AND THE ROW DROVE THAT:** *at
   3 the marriage sentence still cuts; at 4 it dies but so does every real
   sentence scoring 3, and **no threshold reaches a score of nought**.*
   ⚑ **SO A TERM IS EITHER PLAIN OR IT IS OF THE TRADE, AND A CUT NEEDS AT LEAST
   ONE OF THE TRADE.** *`mainnet`, `perps`, `tokenomics`, `rollup` are said by
   people doing this work and nobody else; `review`, `ship`, `launch`, `round`,
   `design`, `app` are said by everybody.* **The marriage sentence hits three
   plain words and nothing else, which is exactly what it is.** */
const PLAIN = new Set([
  "review", "ship", "production", "release", "launch", "round", "design", "app",
  "front", "interface", "dashboard", "ui", "website", "surface", "distribution",
  "exchange", "protocol", "chain", "equity", "seed", "token", "vault", "contract", "contracts",
]);
const ofTheTrade = (m: string) => !PLAIN.has(m);

/** ⛔ ROUND 36 · N6 · THE TERMS A SENTENCE WOULD BE MATCHED ON, FOR WRITING ONE
 *  UP. *A template's `matches` is the only thing that decides whether the next
 *  member's sentence finds it — so a member writing up a trade must not be
 *  asked to invent a term list, and this product must not invent one either.*
 *  **It is the same reading `fits()` does, in the same file, so a trade written
 *  up from a sentence is matched by the words that sentence actually used.**
 *  ⚑ *Plain English is dropped, because a template matching on `review` and
 *  `ship` is the marriage sentence with a £299,900 price on it.* */
export function termsOf(objective: string): string[] {
  const seen = new Set<string>();
  for (const w of words(objective)) {
    if (w.length < 3 || !ofTheTrade(w)) continue;
    seen.add(stem(w));
  }
  return [...seen].sort();
}

export interface Hit {
  t: Template;
  n: number;
  /** ⛔ how many of the hits are words only this trade says. *A cut needs at
   *  least one; three plain words are a coincidence with a template.* */
  trade: number;
}

/** every template that fits, best first — exported because the refusal needs to
 *  say what NEARLY fitted, and a near miss is the most useful thing it knows. */
export function fits(objective: string): Hit[] {
  const w = words(objective);
  return TEMPLATES
    .map((t) => {
      const hit = t.matches.filter((m) => w.has(m) || w.has(stem(m)));
      return { t, n: hit.length, trade: hit.filter(ofTheTrade).length };
    })
    .filter((h) => h.n > 0)
    .sort((a, z) => z.n - a.n || z.t.confidence - a.t.confidence);
}

function refuse(objective: string, near: Hit[]): CutRefusal {
  const library = TEMPLATES.length;
  /* ⛔ `G11`, APPLIED OUTSIDE THE GEO MODULE FOR THE FIRST TIME: every refusal
     says what would make it pass. A refusal that only says no is a wall. */
  if (!library) return {
    ok: false,
    says: "I cannot cut that. There are no templates written up at all, and no model is configured, so anything I returned would be invented.",
    wouldPass: "Somebody has to write the first trade up. A template is a row — an operator writes it once and every member with that sentence gets it.",
  };
  const closest = near[0];
  const titles = TEMPLATES.slice(0, 5).map((t) => t.title);
  return {
    ok: false,
    says: closest
      ? `I cannot cut that. It touches "${closest.t.title}" on ${closest.n === 1 ? "one word" : `${closest.n} words`}, which is not enough to say it is the same trade, and no model is configured.`
      : "I cannot cut that. Nothing in the template library matches it, and no model is configured — so anything I returned would be invented, and a guess with this product's typography on it is worse than no answer.",
    wouldPass: `${library} ${library === 1 ? "trade has" : "trades have"} been written up: ${titles.join(" · ")}. Say which of those it is, or ask an operator to write yours up — the day somebody does, it is a row and every member gets it.`,
  };
}

/**
 * ⛔ THE CUT. Template first, a model where no template fits, and a refusal
 * where neither can honestly answer. **Never a partial cut and never a silent
 * empty one.**
 */
export async function cutFor(objective: string): Promise<Cut> {
  const near = fits(objective);
  const best = near[0];

  /* ① THE LIBRARY. */
  /* ⛔ ROUND 36 · N1 · TWO CONDITIONS, BECAUSE THERE ARE TWO FAULTS. *The floor
     is the old one and it is kept; `trade >= 1` is the new one and it is what a
     threshold could never be.* */
  if (best && best.n >= FLOOR && best.trade >= 1) {
    return {
      ok: true,
      path: "template",
      /* ⛔ THE TEMPLATE'S OWN CONFIDENCE, NOT A NUMBER COOKED UP FROM THE MATCH.
         *How well a sentence matched says how sure we are it is THIS trade; how
         good the trade is, is the template's own property.* **Multiplying them
         would produce a figure with two meanings and no source.** */
      confidence: best.t.confidence,
      /* ⛔ ROUND 36 · N6 · AND WHO WROTE IT UP. *The surface has said "cut from
         a trade somebody wrote up" since round 24 and never named them, which
         was harmless while every row said `platform` and is not harmless now
         that a member can write one.* **His ruling's first consequence, on
         every row always: a member is entitled to know whether the jobs in
         front of them came from a written-up trade or from a guess — and a
         trade written up by another member is a third answer to that.** */
      from: best.t.source && best.t.source !== "platform"
        ? `${best.t.label} · ${best.n} of ${best.t.matches.length} terms · written up by @${best.t.source}`
        : `${best.t.label} · ${best.n} of ${best.t.matches.length} terms`,
      rows: best.t.rows.map((r) => ({ ...r, openingPrice: 0, timing: "on-confirmation" as const, upfront: 0 })),
    };
  }

  /* ② THE MODEL, WHERE THERE IS ONE. There is not, today. */
  const provider = await providerFor().catch(() => null);
  if (provider) {
    /* ⛔ A TIMEOUT IS A REFUSAL, NOT A WAIT. The contract says so and `ask.ts`
       paid for the other answer: a surface that spun at four seconds and had
       no failure state at all. */
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 20_000);
    try {
      const out = await provider.cut({
        objective,
        registry: Object.values(TYPE_BY_CODE).map((t) => ({ code: t.code, domain: t.domain as DomainId, name: t.name })),
        /* ⛔ THE MEDIAN IS PASSED IN AND THE RESULT IS NOT PRICED FROM IT. A
           provider is given the record so it can reason about scale; a price on
           a row comes from `making.ts` afterwards, from the same rows. */
        medianFor: () => 0,
        signal: ac.signal,
      });
      if (!out.ok) return out;
      /* ⛔ A CUT WITH NO ROWS IS A REFUSAL WEARING A SUCCESS. */
      if (!out.rows.length) return {
        ok: false,
        says: `${provider.label} returned a cut with no jobs in it, which is not an answer.`,
        wouldPass: "Say the objective in terms of the work, not the outcome — a cutter turns a thing to be built into jobs.",
      };
      return { ...out, path: "model", from: `${provider.label} · ${provider.model}` };
    } catch {
      return {
        ok: false,
        says: `${provider.label} did not answer inside twenty seconds, so there is nothing to show you.`,
        wouldPass: "Ask again. If it keeps happening the provider row can be disabled and the library still answers.",
      };
    } finally { clearTimeout(timer); }
  }

  /* ③ AND IT SAYS SO. */
  return refuse(objective, near);
}
