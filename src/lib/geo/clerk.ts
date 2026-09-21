/* ─── ROUND 12 · §③ · G8 + G9 + G11 · THE CLERK COUNTERSIGNS ─────────────────

   ⛔ THE ANALYST PROPOSES. THE CLERK COUNTERSIGNS. THEY DO NOT CONFER.
   Two machines reading the same rows and agreeing together is a verdict with no
   address, in a product where every figure names the row it came from. So they
   answer two different questions, and neither can see the other's working:

       the Analyst   is this worth doing
       the Clerk     can it be written down

   ⛔ AND THE CLERK'S FOUR CHECKS ARE ARITHMETIC, NOT A MODEL. Each one is a
   comparison against a number stated once, in this file, so a member can read
   what refused them and argue with it out loud.

     ① ENOUGH DISTINCT OBSERVATIONS   the reading under the work is not thin
     ② ENOUGH SETTLED COMPARABLES     the registry can price it
     ③ WORTH PER SEARCH RECOVERED     against `WORTH_PER_SEARCH`, the ceiling
                                      `house.ts` already states
     ④ ⛔ THE CRITERION IS AN ACT THE HOLDER CONTROLS — and this is the whole
        insight of the round.

   ── ④ IS A LINTER, AND THAT IS THE POINT ───────────────────────────────────

   > *"Ostium is cited in at least one of these 40 India prompts by 12 November"*
   > asks a stranger to guarantee what four models decide to say. **Nobody
   > controls that.**

   Written as a rule in a brief, that dies the first time somebody is in a
   hurry. Written as a list of things nobody controls, with the name of whoever
   actually decides each one, it refuses the sentence automatically — and it
   refuses sentences the brief did not think of.

   ⚑ **IT ALREADY CAUGHT ONE THIS ROUND, ONE LEVEL BELOW THE BRIEF'S OWN
   EXAMPLE.** The Analyst wrote *"2,310 third-party reviews in en-IN are live and
   independently retrievable"* — which reads exactly like an act, and is not.
   The holder controls asking. Strangers decide whether to write. So the Clerk
   narrows it to the send, and the count stays as a measurement that no longer
   decides whether anybody is paid.

   ⛔ THE MEASUREMENT STAYS. IT JUST STOPS DECIDING WHETHER SOMEONE GETS PAID. */
import type { Proposal, ProposedBrick } from "./analyst";
import { THIN } from "../consensus";

export type Verdict = "signed" | "narrowed" | "refused";

export type CheckId = "observations" | "comparables" | "worth" | "act";

export interface Check {
  id: CheckId;
  ok: boolean;
  /** the arithmetic, in figures, so it can be argued with */
  says: string;
  /** ⛔ G11 · what would make it pass. A refusal nobody can act on is a badge. */
  toPass?: string;
}

/** ⛔ the reading under a piece of work is thin below this many distinct
    prompts that came back. A policy number, stated once. `raised`. */
export const ENOUGH_PROMPTS = 30;

/* ── ④ · THINGS NOBODY CONTROLS, AND WHO ACTUALLY DECIDES THEM ──────────────

   ⛔ EACH ROW NAMES THE DECIDER. A refusal that says "not allowed" teaches
   nothing; one that says "four models decide that, not you" tells the writer
   what to do next, which is the whole of `G11`. */
const NOT_YOURS: { re: RegExp; decider: string; instead: string }[] = [
  { re: /\bcite[ds]?\b|\bcitation/i, decider: "the engine decides what it cites", instead: "publish the page it would have to cite" },
  { re: /\bmention(ed|s)?\b|\bnamed by\b|\bappears? in\b/i, decider: "four models decide what they say", instead: "publish what they would have to read" },
  { re: /\brank(s|ed|ing)?\b|\bposition\b|\btop \d/i, decider: "the engine decides the order", instead: "state what goes live, not where it lands" },
  { re: /\bvisibilit(y|ies)\b|\bshare of answers\b|\bper cent of (searches|answers)\b/i, decider: "a measurement decides that, afterwards", instead: "bind the pages, not the percentage" },
  /* ⛔ THE WINDOW IS 40 CHARACTERS AND THE FIRST VERSION HAD NO WINDOW — so it
     refused the rewrite it had just produced. `[^.]*` let "review" at the start
     of *"A review request is sent … and the send log is retrievable"* reach "is
     retrievable" a hundred characters later, and the Clerk's own fix came back
     as a criterion nobody controls. A blunt linter that refuses its own answer
     is worse than no linter: it makes the narrowing look impossible. */
  { re: /\breviews?\b[^.]{0,40}?\b(are|is)\s+(live|published|retrievable|visible)\b/i, decider: "strangers decide whether to write a review", instead: "bind the request you send, and log it" },
  { re: /\btrend(ing|s)?\b|\bgoes viral\b|\bshared \d+ times\b/i, decider: "an audience decides that", instead: "bind what you publish" },
  { re: /\btraffic\b|\bimpressions?\b|\bclick-through\b/i, decider: "a market decides that", instead: "bind the thing that would earn it" },
];

/** the one place that asks whether a sentence is an act. Exported because
    `npm run geo` holds it as a law: no SIGNED criterion may match. */
export function notYours(criterion: string) {
  for (const row of NOT_YOURS) if (row.re.test(criterion)) return row;
  return null;
}

/* ⛔ WHERE A CRITERION IS NOT AN ACT, THE CLERK REWRITES IT RATHER THAN BINNING
   THE WORK. The work is usually fine; the sentence is what cannot be settled. */
const REWRITE: Record<string, (b: ProposedBrick, market: string) => string> = {
  reviews: (_b, market) =>
    `A review request is sent to every customer who bought in ${market} in the last ninety days, `
    + `and the send log is retrievable.`,
};

export interface Countersigned {
  brick: ProposedBrick;
  verdict: Verdict;
  checks: Check[];
  /** ⛔ G10 · the changed line. Left is what the Analyst wrote, right is what
      the Clerk will sign, and the diff is the card. */
  changed?: { was: string; now: string; why: string };
  /** the sentence under the card, in `VOICE.md`'s voice */
  line: string;
}

export interface Countersignature {
  rows: Countersigned[];
  signed: number;
  narrowed: number;
  refused: number;
  /** what the block costs after the Clerk has been through it */
  totalGbp: number;
  /** cost per monthly search recovered, on the lines it will actually sign */
  perSearch: number | null;
}

export function countersign(
  proposal: Proposal,
  opts: { shortfall: number; distinctPrompts: number; ceiling: number },
): Countersignature {
  const rows: Countersigned[] = [];

  /* ③ is a block-level question — what the whole thing costs against what the
     whole thing recovers — so it is computed once, on the priced lines. */
  const priced = proposal.bricks.filter((b) => b.price.n >= THIN);
  const total = priced.reduce((t, b) => t + b.price.gbp, 0);
  const perSearch = opts.shortfall > 0 ? Number((total / opts.shortfall).toFixed(2)) : null;

  for (const brick of proposal.bricks) {
    const checks: Check[] = [];

    checks.push(opts.distinctPrompts >= ENOUGH_PROMPTS
      ? { id: "observations", ok: true, says: `${opts.distinctPrompts} of the ${ENOUGH_PROMPTS} distinct questions this needs came back.` }
      : { id: "observations", ok: false, says: `Only ${opts.distinctPrompts} distinct questions came back; ${ENOUGH_PROMPTS} is the floor.`,
          toPass: `Read ${ENOUGH_PROMPTS - opts.distinctPrompts} more of the governed set in this market.` });

    checks.push(brick.price.n >= THIN
      ? { id: "comparables", ok: true, says: `${brick.price.n} settled jobs of this type. The median is £${brick.price.gbp.toLocaleString("en-GB")}.` }
      : { id: "comparables", ok: false,
          says: brick.typeCode
            ? `${brick.price.n} settled jobs of ${brick.typeCode}; ${THIN} is the floor for a median.`
            : `Nothing in the registry settles this kind of work, so there is no median to price it from.`,
          toPass: brick.typeCode
            ? `${THIN - brick.price.n} more settled jobs of ${brick.typeCode}.`
            : `Three settled jobs of a type that fits, or fold the requirement into a job that already has one.` });

    checks.push(perSearch === null || perSearch <= opts.ceiling
      ? { id: "worth", ok: true, says: `£${(perSearch ?? 0).toFixed(2)} a month for every search this recovers, against a ceiling of £${opts.ceiling}.` }
      : { id: "worth", ok: false, says: `£${perSearch.toFixed(2)} a month for every search this recovers. The ceiling is £${opts.ceiling}.`,
          toPass: `Cut the block to £${Math.floor(opts.ceiling * opts.shortfall).toLocaleString("en-GB")} or find a market where the same work recovers more.` });

    const wrong = notYours(brick.criterion);
    const rewrite = wrong ? REWRITE[brick.field] : undefined;
    checks.push(!wrong
      ? { id: "act", ok: true, says: `The criterion is something the holder does, and anybody can check it afterwards.` }
      : { id: "act", ok: false, says: `This binds payment to something the holder does not control — ${wrong.decider}.`,
          toPass: rewrite ? `Bind the act instead: ${wrong.instead}.` : wrong.instead });

    /* ⛔ THE VERDICT IS MECHANICAL AND IT IS ORDERED. A line the registry cannot
       price is REFUSED, because a job nobody can price is a job nobody can
       defend — and the Clerk will not narrow its way around a missing price.
       A line whose SENTENCE is wrong is NARROWED, because the work is fine. */
    let verdict: Verdict = "signed";
    let changed: Countersigned["changed"];
    let line = "";
    const failed = checks.filter((c) => !c.ok);

    if (failed.some((c) => c.id === "comparables" || c.id === "observations" || c.id === "worth")) {
      verdict = "refused";
      const f = failed.find((c) => c.id === "comparables" || c.id === "observations" || c.id === "worth")!;
      /* ⛔ THE SENTENCE UNDER THE CARD IS NOT THE CHECK AGAIN. The first version
         set `line` to `says + toPass`, and the card then printed the same two
         sentences twice, eight pixels apart — measured on the rendered page.
         The check states the arithmetic; this says what it means to the person
         reading it, which is `VOICE.md`'s whole distinction. */
      line = f.id === "comparables"
        ? `Nobody has settled work like this, so nobody can tell you what it is worth. Get one priced and this comes back.`
        : f.id === "worth"
          ? `It costs more to close this than the searches it wins are worth. The reading stands; the work does not.`
          : `Too few answers came back to write work against. Read the market again first.`;
    } else if (wrong && rewrite) {
      verdict = "narrowed";
      changed = { was: brick.criterion, now: rewrite(brick, proposal.marketName), why: `${wrong.decider}. You control the send.` };
      line = `You are being paid for the work, not for what four models decide to say about it.`;
    } else if (wrong) {
      verdict = "refused";
      line = `${wrong.decider}. ${wrong.instead}.`;
    } else {
      line = `Priced at the median of ${brick.price.n} settled jobs, and the line anybody can check is one you can go and do.`;
    }

    rows.push({ brick, verdict, checks, changed, line });
  }

  const signedRows = rows.filter((r) => r.verdict !== "refused");
  return {
    rows,
    signed: rows.filter((r) => r.verdict === "signed").length,
    narrowed: rows.filter((r) => r.verdict === "narrowed").length,
    refused: rows.filter((r) => r.verdict === "refused").length,
    totalGbp: signedRows.reduce((t, r) => t + r.brick.price.gbp, 0),
    perSearch,
  };
}
