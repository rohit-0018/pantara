/* ─── ROUND 28 · L4 · THE TRUST SCORE, DESIGNED FROM SCRATCH, AND PUBLIC ─────

   ⛔ **HIS BRIEF, VERBATIM, BECAUSE IT IS THE SPECIFICATION:** *"The trust score
   is available to everyone and you need to think very carefully for how to
   design it from scratch, think about how is it other subjective scores have
   failed like in uber and the like and how linked in failed. Think about the
   advantage the entire ecosystem of Pantara has and design it."*

   **The study, the refero base, the motion base and the three gaming vectors
   are in `notes/bell-and-score.md`. This file is the arithmetic.**

   ── ⛔ THE ONE CONSTRAINT THAT DECIDES EVERYTHING ELSE ─────────────────────

   > # **NO COMPONENT OF THIS FIGURE MAY BE AN OPINION TYPED BY ANOTHER MEMBER.**
   > *Uber's rating measures how a stranger felt. LinkedIn's endorsement costs
   > the giver nothing and is therefore unbounded in supply.* **Every point here
   > comes from a row somebody had to ACT to create: an address proven, an
   > identity checked, a fact the member filled in about themselves, or a job
   > two different people both ticked.** *There is no control anywhere in this
   > product for saying anything about another member, and this file reads no
   > field that could hold one.*

   ── THE SHAPE HE RULED ────────────────────────────────────────────────────

   *"`0` at the door · rising toward `50` on identity checks and a filled profile
   · and above that it moves on COMPLETING bricks and on PAYING for them."*

       score = min(100, identity[20] + profile[30] + delivery[50] + paying[25])

   ⛔ **THE 50 IS A CEILING ON WHAT A MEMBER CAN SUPPLY ABOUT THEMSELVES, NEVER A
   FLOOR WORK HAS TO CLEAR.** *`delivery` is ADDED from zero, so a member with
   nothing else and one accepted delivery reads 7 — his own sentence, that a
   real member's first delivered brick must move the figure.* ⚑ **And the
   ceiling is the anti-Sybil argument: a bar above 50 cannot be cleared by an
   account that has only ever typed things about itself.**

   ⛔ **AND THE DARK HALF RESERVES NO HEADROOM.** *Today's maximum is already
   20 + 30 + 50 = 100.* **`paying` is added on top of a full scale and the total
   is clamped, so the day a payments table exists NO SCORE FALLS** — a member at
   100 stays at 100 and a member at 80 gains a way to reach it. The scale is
   0–100 before and after.                                                    */
import { MEMBER_BY_HANDLE } from "./seed";
import { confirmed, declared } from "./registrations";
import { standingOf, betaQuantile, type Standing } from "./standing";
import { JOINED } from "./joined";
import type { Member } from "./types";

/* ─── ⛔ ROUND 37 · N2 · WHAT THE RECORD IS, IN ONE GRAMMAR AND TWO LENGTHS ──

   ⛔ **HIS RULING, `BRIEF-21.md`:** *"when someone is onboarded they should be
   able to see the simulated accounts there for the meantime and we can always
   remove them there is no rush in that regard."* **The seeded world STAYS
   VISIBLE — so labelling it honestly is what that ruling requires, and deleting
   it would contradict him outright.**

   ⛔ **AND THERE IS ONE WORDING, WHICH IS `FB6`'s RULE: pick one, delete two.**
   *The long form has been in this product since round 28 and renders on a
   member's record. The short form is the same sentence with the same subject,
   and it exists because the place that needed it could not hold a paragraph —
   not because a second voice was wanted.* ⚑ **They live on adjacent lines so a
   rewording cannot move one and leave the other.**

   ⛑ **AND THE SHORT FORM SAYS TWO THINGS BECAUSE TWO ARE TRUE.** *Round 36 `N3`
   put a member's own project on `/projects` beside the fixture's twenty-four,
   and round 23 put member-posted jobs in the Market — so "seeded" alone
   understates it now, and "live" was always an overstatement.*           */
export const SEEDED_LONG =
  "This member is part of the record Pantara was seeded with. There is no account behind them and no address to prove.";

/** ⛔ THE SAME FACT WHERE ONLY A LINE FITS — and it is EIGHT words against the
 *  five it replaces, which is the whole of the budget this was allowed.
 *  *`BRIEF-13`'s rule is subtract before you add, and this adds three words to
 *  the first screen of seven surfaces.* **It buys the one thing a member could
 *  not get any other way, and the first version — "seeded, plus what members
 *  have done since" — was eleven and said the second half twice, because every
 *  one of those surfaces already draws what members have done.** */
export const SEEDED_SHORT = "read from the record — most of it seeded";

/* ─── THE CEILINGS, IN ONE PLACE, BECAUSE A SURFACE PRINTS THEM ─────────────
   ⛔ *`Trust` carries `of` on every part and `REACH` is where it comes from, so
   no component can print a denominator this file does not hold.* */
export const REACH = { identity: 20, profile: 30, delivery: 50, paying: 25 } as const;
export const TOP = 100;

export type PartKey = keyof typeof REACH;

/** One proof, one field, or the absence of one. `at` is when it became true. */
export interface Ground {
  /** what a reader sees, in the member's own terms */
  says: string;
  held: boolean;
  /** what it is worth when held */
  worth: number;
  /** ⛔ what would make it true — `G11`'s rule, and a refusal that says nothing
   *  is the thing round 15 found eleven times. */
  would?: string;
}

export interface Part {
  key: PartKey;
  /** the heading a reader scans, about SOMEBODY ELSE */
  name: string;
  /** one line saying what this component IS. Never what to do about it. */
  what: string;
  /* ─── ⛔ ROUND 40 · N4 · THE SAME TWO THINGS, SAID TO THEIR OWNER ─────────

     ⛔ **HIS OWN RECORD IS TITLED "This is you. The row exists and it is yours"
     AND THEN DESCRIBES HIM IN THE THIRD PERSON THROUGHOUT** — *"Who vouched for
     them", "What they have filled in — Their own words, and nobody checked
     them".* **Those labels are correct when he is reading a stranger and they
     were served to him about himself.**

     ⛑ **A RENAME WOULD BREAK THE STRANGER'S VIEW, AND THE ACCEPTANCE RE-CHECKS
     IT:** *open an INVENTED member's record as the same member, and it FAILS if
     any of these now addresses that member in the second person.* **So the part
     carries both forms and the surface picks by who is reading** — which is the
     row's own instruction: copy that knows who is reading, never a rename.
     ⚑ *Optional, so a part that reads identically either way says so by leaving
     them out rather than by repeating itself.* */
  /** the same heading when the reader is its owner */
  yourName?: string;
  /** the same line when the reader is its owner */
  yourWhat?: string;
  got: number;
  of: number;
  grounds: Ground[];
  /** ⛔ how many rows sit behind it — the Teal pattern, and the thing that makes
   *  a composite figure openable rather than merely decomposed. */
  rows: number;
  /** where those rows are, or null when the component has none to open */
  open: string | null;
  /** ⛔ SET ONLY ON THE DARK COMPONENT. A part that is `notYet` is never drawn
   *  as a zero: the screen says it is not measured. */
  notYet?: string;
}

export interface Trust {
  handle: string;
  /** 0–100, public, and the only number this product calls a trust score */
  score: number;
  parts: Part[];
  /** ⛔ the one sentence the row asks for: what this figure is made of */
  made: string;
  /** what would move it next, in the member's own language. Empty at the top. */
  next: string;
  /** the delivery component's own figure, kept so a surface can say which */
  standing: Standing;
}

/* ─── ① WHO VOUCHED FOR THEM ────────────────────────────────────────────────
   ⛔ **FACTS SOMEBODY ELSE ESTABLISHED, AND THAT IS THE WHOLE DEFINITION.** *A
   proven address is the only thing at the door that is not free — one address,
   one account (`credentials.email` is `unique`).* ⚑ **An organisation's twenty
   is split between the two checks it can pass; a person's is not, because
   `entityVerified` is not a thing a person can be.** */
function identity(m: Member): Part {
  const org = m.kind === "organisation";
  /* ⛔ AND THE REFUSAL TELLS THE TRUTH ABOUT WHICH KIND OF MEMBER THIS IS.
     *Round 15's eleventh finding, inverted: a stale REFUSAL is found by nothing,
     because everything about it reads as rigour.* **"The code sent to this
     address was never entered" is false for a member the record invented — they
     have no `credentials` row and they never will, which is
     `0015_credentials.sql`'s own boundary between real and invented.** */
  const walkedIn = JOINED.has(m.handle);
  const grounds: Ground[] = [
    {
      says: "The address on the account is proven",
      held: typeof m.addressProven === "number",
      worth: 8,
      would: walkedIn
        ? "The one-time code sent to this address has not been entered."
        : SEEDED_LONG,
    },
    {
      says: "Identity checked",
      held: m.identityVerified,
      worth: org ? 6 : 12,
      would: "No identity check has been run.",
    },
  ];
  if (org) {
    grounds.push({
      says: "Entity checked",
      held: m.entityVerified,
      worth: 6,
      would: "The company behind this account has not been checked.",
    });
  }
  const got = grounds.reduce((t, g) => t + (g.held ? g.worth : 0), 0);
  return {
    key: "identity", name: "Who vouched for them", yourName: "Who vouched for you", of: REACH.identity, got, grounds,
    what: "Checks somebody else ran. Nothing here is self-declared.",
    rows: grounds.filter((g) => g.held).length,
    open: null,
  };
}

/* ─── ② WHAT THEY HAVE FILLED IN ────────────────────────────────────────────
   > # ⛔ **THE RULE THAT MAKES `0` AT THE DOOR LITERALLY TRUE, AND NOTHING IS SUBTRACTED TO GET IT.**
   > *`joinPantara.ts:101` writes `kind`, `domains`, `capital`, `consent` and
   > `joined_at` — and nothing else.* **So the six facts counted here are six the
   > door does not ask.** *The eight answers at the door are what it takes to
   > have an account at all: the price of entry, not a contribution.* ⚑ **And
   > the surface says that in its own words rather than leaving a reader to
   > wonder why a filled-in door reads zero.** */
const FILLED = 5;

function profile(m: Member): Part {
  const grounds: Ground[] = [
    /* ⚑ EVERY REFUSAL IS A STATEMENT OF FACT AND NOT AN INSTRUCTION. *This
       figure is public — a stranger reads it far more often than its owner
       does, and "enter your code" on somebody else's record is a sentence
       addressed to the wrong person.* **The one line that tells the owner what
       to do is `next`, and the surface draws it only on their own record.** */
    { says: "A line about what they do", held: !!m.bio.trim(), worth: FILLED, would: "Nothing written yet." },
    { says: "Where they are", held: !!m.location.trim(), worth: FILLED, would: "No location given." },
    { says: "The law they contract under", held: !!m.jurisdiction.trim(), worth: FILLED, would: "No jurisdiction given, and it decides which contracts they can be party to." },
    { says: "A Pantara Life card", held: !!m.personal, worth: FILLED, would: "What they want and offer outside work is not filled in." },
    { says: "Work from before Pantara", held: !!(m.prior && m.prior.length), worth: FILLED, would: "Nothing declared from before Pantara. Nobody here ticked it either way." },
    /* ⛔ ROUND 39 · N2 · IT COUNTED A STRING NOBODY HAD CHECKED.
       > **HIS RULING:** *a declared number "opens nothing until confirmed"* —
       > and a public figure is something it was opening.
       ⛑ **THE GROUND REMAINS AND HIS STANDING RULING SURVIVES WITH IT:** *six
       grounds of five is thirty, and twenty for the checks makes the fifty a
       member can reach.* **Deleting it would cap this half at 25 of a stated
       30 — permanently unreachable — and drop his figure to 45.** *So it is
       kept, and simply unheld until somebody else confirms one.*
       ⚑ **AND THIS CARD WAS ALREADY SPLIT AGAINST ITSELF ON EXACTLY THIS
       POINT:** *its identity half tells the member "Checks somebody else ran.
       Nothing here is self-declared", while this half was counting a
       self-declared string.* **His ruling settles it against this half.** */
    { says: "A credential somebody checked", held: confirmed(m).length > 0, worth: FILLED,
      would: declared(m).length
        ? `${declared(m).length === 1 ? "A registration is" : `${declared(m).length} registrations are`} on this record, put there by the member. Nobody else has checked ${declared(m).length === 1 ? "it" : "them"}.`
        : "No registration or licence number given." },
  ];
  const got = grounds.reduce((t, g) => t + (g.held ? g.worth : 0), 0);
  return {
    key: "profile", name: "What they have filled in", yourName: "What you have filled in", of: REACH.profile, got, grounds,
    what: "Their own words, and nobody checked them. The eight answers at the door are not counted here — those are what it takes to have an account.",
    yourWhat: "Your own words, and nobody checked them. The eight answers you gave at the door are not counted here — those are what it takes to have an account.",
    rows: grounds.filter((g) => g.held).length,
    /* its rows ARE its grounds — the fields, filled and empty, are what is
       behind it, and the disclosure is the opening. */
    open: null,
  };
}

/* ─── ③ WORK OTHER PEOPLE ACCEPTED ──────────────────────────────────────────

   ⛔ **THE FIFTH PERCENTILE, SHIFTED BY THE PRIOR — NOT THE MEAN.**
   *`standingOf().score` is the posterior MEAN: it reads `60` after a single
   delivery and would read `50` on a Beta(2,2) prior with no evidence at all,
   which is why that function special-cases it to `0`.* **A component built on
   the mean hands a brand-new account half the range for nothing** — which is
   Uber's compression in a different costume.

   ⚑ **THE SHIFT IS WHAT MAKES ZERO MEAN ZERO.** *`betaQuantile(0.05, 2, 2)` is
   `0.135350` — the honest lower bound with no evidence — so subtracting it and
   rescaling puts the no-evidence state at exactly `0` and makes every point
   above it bought with evidence.*

   Driven against `betaQuantile`, the same function the product runs:
   nothing `0` · 1 clean `7` · 5 `23` · 10 `32` · 30 `42` · 100 `47` ·
   10 clean with 1 failed `28` · 1 clean with 1 failed `3` · 1 failed alone `0`.
   **It never reaches 50, and that is the point: a thin record and a thick record
   cannot read alike, and no amount of perfection substitutes for evidence.**   */
const PRIOR_LO = betaQuantile(0.05, 2, 2);

export function deliveryPoints(alpha: number, beta: number): number {
  const lo = betaQuantile(0.05, alpha, beta);
  return Math.round(REACH.delivery * Math.max(0, (lo - PRIOR_LO) / (1 - PRIOR_LO)));
}

function delivery(m: Member, s: Standing): Part {
  const got = deliveryPoints(s.alpha, s.beta);
  /* ⛔ EVERY LINE HERE IS A COMPLETE TRUE SENTENCE AND CARRIES NO POINTS OF ITS
     OWN (`worth: 0`), SO THE SHEET PRINTS NO MARKER BESIDE IT. *The first
     version printed a green `yes` against "1 job returned or disputed" — a
     failure marked in the colour this product uses for verified work, which is
     `BRIEF-14`'s rule about a ground that distinguishes nothing turned into a
     ground that says the opposite of what it means.* **These are the facts the
     component's arithmetic is over; the arithmetic itself is `got`.** */
  const grounds: Ground[] = [
    {
      says: s.delivered === 0
        ? "Nobody has ticked anything of theirs yet — and declaring a job done is not this, both sides have to tick it"
        : `${s.delivered} ${s.delivered === 1 ? "delivery" : "deliveries"} ticked by the other side`,
      held: true, worth: 0,
    },
    {
      says: s.acceptedBy === 0
        ? "No counterparties yet — and who accepted it counts as much as how many, because the k-th delivery to the same person is worth 1/k"
        : `${s.acceptedBy} different ${s.acceptedBy === 1 ? "counterparty" : "counterparties"} — the k-th delivery to the same person is worth 1/k`,
      held: true, worth: 0,
    },
    {
      says: s.failed === 0
        ? "Nothing has been handed back"
        : `${s.failed} ${s.failed === 1 ? "job" : "jobs"} returned or disputed`,
      held: true, worth: 0,
    },
  ];
  return {
    key: "delivery", name: "Work other people accepted", yourName: "Work other people accepted from you", of: REACH.delivery, got, grounds,
    what: "Every point here is a job two different people both ticked. Saying you finished is not enough.",
    rows: s.events.length,
    /* ⛔ THE ONE COMPONENT WHOSE ROWS LIVE SOMEWHERE ELSE, AND IT POINTS AT THEM
       RATHER THAN DRAWING THEM TWICE. *`L3` put every standing event on this
       page already — naming its brick, who ticked it and its `1/k` weight — and
       `scripts/standing.mjs` reads them out of `innerText`.* **A second copy
       inside a closed disclosure would be two homes for one list AND would take
       the first one out of `innerText` if the first were the one removed.**
       ⚑ *Both surfaces that mount `Trust` carry `id="accepted"` on the section
       holding those rows: `record/[handle]/page.tsx` and `Arrived.tsx`.* */
    open: s.events.length ? "#accepted" : null,
  };
}

/* ─── ④ ⛔ WHAT THEY PAID FOR — NAMED, AND NOT MEASURED ─────────────────────

   > *The brief: "the paying component is NAMED, reads **not yet measured**, and
   > the scale does not change when the money round fills it — no score falls
   > the day it arrives. It is the one component excepted from 'opens into its
   > rows', because it has none, and the screen says that rather than showing a
   > zero."*

   **Nothing in this product records that anybody paid anybody.** *There is no
   payments table; `0018_payouts.sql` holds a DESTINATION and a `payouts` row
   whose `state` is never anything but unpaid while `payoutConfigured()` is
   false, and the settlement figures on the record are the generator's.*
   ⛔ **So this returns `got: 0` AND `notYet`, and `components/Trust.tsx` is
   forbidden from drawing a bar for a part that carries `notYet`.**           */
function paying(): Part {
  return {
    key: "paying", name: "What they paid for", yourName: "What you paid for", of: REACH.paying, got: 0, grounds: [], rows: 0, open: null,
    what: "Money moving between members is the other half of a completed deal.",
    notYet: "Not yet measured. Nothing in Pantara records that anybody paid anybody, so this is empty for every member alike — it is not a zero anyone earned. When it is measured it will add to the figure and take nothing away: no score falls the day it arrives.",
  };
}

/* ─── THE FIGURE ────────────────────────────────────────────────────────────
   ⛔ **CLAMPED, AND THE CLAMP IS ONLY EVER BINDING ONCE `paying` EXISTS.** */
export function trustOf(handle: string): Trust {
  const m = MEMBER_BY_HANDLE[handle];
  const s = standingOf(handle);
  const parts: Part[] = m
    ? [identity(m), profile(m), delivery(m, s), paying()]
    : [];
  const score = Math.min(TOP, parts.reduce((t, p) => t + p.got, 0));

  /* ⛔ ONE SENTENCE SAYING WHAT IT IS MADE OF — the row's own end: "understand
     in one sentence what it is made of". *It names the components that are
     actually carrying it, in the order they carry it, so the sentence differs
     between a member who has done work and one who has only filled a form.* */
  const carrying = parts
    .filter((p) => p.got > 0)
    .sort((a, z) => z.got - a.got)
    .map((p) => `${p.name.toLowerCase()} (${p.got})`);
  const made = score === 0
    ? "Nothing has happened on this account yet. Every part of this figure is a row somebody had to act to create, and there are none."
    : `Out of ${TOP}: ${carrying.join(", ")}. Nothing here was typed by another member.`;

  /* what would move it next — the lowest-hanging ground that is not held, and
     never a nudge to farm the figure. */
  const wanting = parts.find((p) => !p.notYet && p.got < p.of && p.grounds.some((g) => !g.held && g.worth > 0));
  const g = wanting?.grounds.find((x) => !x.held && x.worth > 0);
  const next = score >= TOP
    ? ""
    : g
      ? `${g.says} — worth ${g.worth}. ${g.would ?? ""}`.trim()
      : "It moves when somebody else ticks work they accepted from them.";

  return { handle, score, parts, made, next, standing: s };
}

/* ─── ⛔ AND THE BARS READ THIS NUMBER ───────────────────────────────────────
   *`Society.bar.minStanding` and `PersonalCard.bars.minStanding` both compared
   against `standingOf().score` — the posterior mean — which is a different
   scale from this one.* **`BRIEF-28` L4: "a bar of 62 must not silently mean two
   things before and after."** *The seeded bars were re-derived onto this scale
   in `seed.ts`; this is the one function that decides what a bar is compared
   against, so there is one home for the answer.* */
export function clearsBar(handle: string, minStanding: number): boolean {
  return trustOf(handle).score >= minStanding;
}
