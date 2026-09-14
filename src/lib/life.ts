import { MEMBERS, MEMBER_BY_HANDLE, BRICKS, ME } from "./seed";
import { neighbours, other } from "./network";
import { standingOf } from "./standing";
import { mulberry, hash, some, pick } from "./rng";
import { DOMAIN_BY_ID } from "./taxonomy";
import type { DomainId } from "./types";

/* ── L3 · WHAT PANTARA LIFE IS FOR, AND HOW IT WORKS ───────────────────────
   His question, answered in the model rather than in a sentence.

   WHAT YOU DO HERE. You find a PERSON, not a job. The Market matches a brief to
   whoever can fill it; this matches two people to each other. The unit is not a
   listing, it is somebody's INTENT: what they are looking for, and what they are
   open to giving.

   HOW IT WORKS. Every intent has a mirror. "Looking for a co-founder" mirrors
   "open to co-founding". "Wants a mentor in tokenomics" mirrors "will mentor in
   tokenomics". A match is made when YOUR want meets THEIR offer — and it is
   called a mutual match only when it runs both ways, which is rarer and worth
   more. Nothing is ranked by activity, looks, or how recently somebody logged
   in, because none of those is a fact about what two people want.

   AND THE ACTION IS AN INTRODUCTION, NOT A CLAIM. You cannot take a person off a
   shelf. You ask somebody you have both worked with to introduce you, and their
   own consent terms decide whether that is even allowed. Where you share nobody,
   the card says so and offers the only honest alternative: a direct ask, if they
   accept those. */

export type IntentId =
  | "cofounder" | "mentor" | "advise" | "invest" | "hire" | "join"
  | "collaborate" | "introduce" | "learn";

export const INTENTS: {
  id: IntentId; want: string; offer: string; mirror: IntentId; hue: string; blurb: string;
}[] = [
  { id: "cofounder", want: "A co-founder", offer: "Open to co-founding", mirror: "cofounder", hue: "var(--color-d-pr)", blurb: "Somebody to start a thing with, from the beginning, on equal terms." },
  { id: "mentor", want: "A mentor", offer: "Will mentor", mirror: "advise", hue: "var(--color-d-rs)", blurb: "Somebody further along in a field you are moving into." },
  { id: "advise", want: "Somebody to advise", offer: "Will take advice", mirror: "mentor", hue: "var(--color-d-rs)", blurb: "The other side of a mentorship." },
  { id: "invest", want: "Investment", offer: "Investing", mirror: "invest", hue: "var(--color-d-cp)", blurb: "Capital, and somebody to put it behind." },
  { id: "hire", want: "Somebody to hire", offer: "Open to being hired", mirror: "join", hue: "var(--color-d-fe)", blurb: "A long engagement rather than a single job." },
  { id: "join", want: "A team to join", offer: "Building a team", mirror: "hire", hue: "var(--color-d-fe)", blurb: "The other side of hiring." },
  { id: "collaborate", want: "A collaborator", offer: "Open to collaborating", mirror: "collaborate", hue: "var(--color-d-tk)", blurb: "One piece of work, two people, neither in charge." },
  { id: "introduce", want: "Introductions", offer: "Will make introductions", mirror: "introduce", hue: "var(--color-d-gr)", blurb: "Into a field, a city or a room you are not in yet." },
  { id: "learn", want: "To learn a field", offer: "Will teach a field", mirror: "learn", hue: "var(--color-d-ds)", blurb: "Unpaid, unhurried, and not a job." },
];

export const INTENT_BY_ID = Object.fromEntries(INTENTS.map((i) => [i.id, i])) as Record<IntentId, typeof INTENTS[number]>;

export type LifeProfile = {
  handle: string;
  wants: IntentId[];
  offers: IntentId[];
  fields: DomainId[];
  place: string;
  line: string;              /* one line in their own words */
};

/* Deterministic, so a profile is the same on every render and on both sides of
   a match. Real people would write these; here they are drawn from the record
   each person already has. */
let CACHE: Map<string, LifeProfile> | null = null;

function build(): Map<string, LifeProfile> {
  if (CACHE) return CACHE;
  const out = new Map<string, LifeProfile>();
  const LINES = [
    "Interested in the boring parts nobody writes down.",
    "I would rather ship one thing properly than four things nearly.",
    "Looking for people who argue about the spec before the code.",
    "Most of my best work started as somebody else's half-finished idea.",
    "I say no a lot. When I say yes I finish.",
    "Happy to be the second person on something.",
    "I like being the one who reads the contract.",
    "Quiet operator. Ask anybody I have worked with.",
  ];
  for (const m of MEMBERS) {
    if (m.removed) continue;
    const rr = mulberry(hash(`life${m.handle}`));
    const done = BRICKS.filter((b) => b.holder === m.handle && ["verified", "settled"].includes(b.state));
    const fields = [...new Set(done.map((b) => b.domain))].slice(0, 3);
    const wants = some(rr, INTENTS.map((i) => i.id), 1, 2) as IntentId[];
    const offers = some(rr, INTENTS.map((i) => i.id).filter((i) => !wants.includes(i as IntentId)), 1, 2) as IntentId[];
    out.set(m.handle, {
      handle: m.handle, wants, offers, fields,
      place: m.location,
      line: pick(rr, LINES),
    });
  }
  CACHE = out;
  return out;
}

export function lifeProfile(handle: string): LifeProfile | null {
  return build().get(handle) ?? null;
}

export type LifeMatch = {
  handle: string;
  /** their offer that answers your want */
  answers: { want: IntentId; theirOffer: IntentId }[];
  /** your offer that answers their want */
  youAnswer: { theirWant: IntentId; yourOffer: IntentId }[];
  mutual: boolean;
  sharedFields: DomainId[];
  samePlace: boolean;
  /** who could introduce you, from confirmed work only */
  via: string[];
  /** may they be approached directly, on their own terms */
  direct: boolean;
  score: number;
};

export function matchesFor(me: string, filter?: IntentId): LifeMatch[] {
  const mine = lifeProfile(me);
  if (!mine) return [];
  const myCircle = new Set(neighbours(me).map((e) => other(e, me)));

  const out: LifeMatch[] = [];
  for (const [handle, p] of build()) {
    if (handle === me) continue;
    const m = MEMBER_BY_HANDLE[handle];
    if (!m || m.removed || m.consent.cardVisibility === "private") continue;

    const answers = mine.wants
      .filter((w) => p.offers.includes(INTENT_BY_ID[w].mirror))
      .map((w) => ({ want: w, theirOffer: INTENT_BY_ID[w].mirror }));
    const youAnswer = p.wants
      .filter((w) => mine.offers.includes(INTENT_BY_ID[w].mirror))
      .map((w) => ({ theirWant: w, yourOffer: INTENT_BY_ID[w].mirror }));
    if (!answers.length && !youAnswer.length) continue;
    if (filter && !answers.some((a) => a.want === filter) && !youAnswer.some((a) => a.theirWant === filter)) continue;

    const sharedFields = p.fields.filter((f) => mine.fields.includes(f));
    const samePlace = p.place === mine.place;

    /* Who can introduce you: somebody you have BOTH finished confirmed work
       with, and whose own terms allow an introduction. */
    const via = [...myCircle].filter((h) =>
      neighbours(h).some((e) => other(e, h) === handle) &&
      MEMBER_BY_HANDLE[h]?.consent.mayIntroduce !== "nobody");

    const mutual = answers.length > 0 && youAnswer.length > 0;
    const st = standingOf(handle);
    out.push({
      handle, answers, youAnswer, mutual, sharedFields, samePlace, via,
      direct: m.consent.contactable === "anyone",
      /* Mutual first, then a shared field, then somebody who can introduce you.
         Standing breaks ties and nothing else does — this is not a ranking of
         people. */
      score: (mutual ? 100 : 0) + sharedFields.length * 20 + (via.length ? 18 : 0) + (samePlace ? 9 : 0) + (st?.score ?? 0) / 100,
    });
  }
  return out.sort((a, z) => z.score - a.score);
}

export function reasonFor(m: LifeMatch): string {
  const bits: string[] = [];
  if (m.mutual) bits.push("You each want what the other is offering");
  else if (m.answers.length) bits.push(`They are ${INTENT_BY_ID[m.answers[0].theirOffer].offer.toLowerCase()}`);
  else bits.push(`They want ${INTENT_BY_ID[m.youAnswer[0].theirWant].want.toLowerCase()}, which you offer`);
  if (m.sharedFields.length) bits.push(`${m.sharedFields.length === 1 ? DOMAIN_BY_ID[m.sharedFields[0]].name : `${m.sharedFields.length} fields`} in common`);
  if (m.samePlace) bits.push("same place");
  return bits.join(" · ");
}

/* How many people are actually offering the mirror of each want, right now.
   The Life door showed five identical hearts and no figure, so it made a claim
   ("a co-founder") with nothing behind it. Every other door on the platform
   carries a live count; this one should too. */
export function intentSupply(): Record<IntentId, number> {
  const out = Object.fromEntries(INTENTS.map((i) => [i.id, 0])) as Record<IntentId, number>;
  for (const m of MEMBERS) {
    if (m.removed) continue;
    const p = lifeProfile(m.handle);
    if (!p) continue;
    for (const o of p.offers) {
      /* somebody offering X supplies whoever wants X's mirror */
      const want = INTENTS.find((i) => i.mirror === o)?.id ?? o;
      out[want] = (out[want] ?? 0) + 1;
    }
  }
  return out;
}
