import { MEMBER_BY_HANDLE, BRICKS, ME } from "./seed";
import { standingOf } from "./standing";
import type { Tier } from "./escalation";
import { PRICE_OF } from "./pricing";

/* ⛔ §V · THE SEVENTEEN PLACES ARE A PROGRESSION, NOT A FILING SYSTEM.

   They were grouped by the job you came to do — Find work, Do the work, Get
   paid — which tells a stranger nothing about what they can actually reach. He
   asked for the other axis: WHAT YOU HAVE UNLOCKED, top to bottom, ending at the
   two tiers you pay for.

   Six stages. The first four are free and are reached by DOING something, which
   is the whole reason it reads as a progression rather than a price list: the
   product's own argument is that a record is earned, so the switcher should be
   earned too. The last two are bought.

   Whether a stage is reached is computed from the record, never stored. */

export type StageId = "start" | "checked" | "working" | "standing" | "operator" | "house";

export interface Stage {
  id: StageId;
  tag: string;               /* the solid label at the head of the stage */
  name: string;
  how: string;               /* what gets you here, in one line */
  hue: string;
  paid?: Tier;
  price?: string;
  places: { slug: string; note: string }[];
}

export const STAGES: Stage[] = [
  {
    id: "start", tag: "01 · OPEN", name: "A free account, cold",
    how: "Nothing asked for. Everything here is readable before you sign anything.",
    hue: "var(--color-ink-3)",
    places: [
      { slug: "onboarding", note: "six answers, two minutes" },
      { slug: "market", note: "read every open job" },
      { slug: "consensus", note: "what every field settles at" },
      { slug: "wire", note: "what just happened" },
      { slug: "race", note: "three boards, read-only" },
      { slug: "premium", note: "what each plan allows" },
    ],
  },
  {
    id: "checked", tag: "02 · CHECKED", name: "After the two-minute check",
    how: "One identity check. It is the line between reading the market and being in it.",
    hue: "var(--color-d-in)",
    places: [
      { slug: "record", note: "your own row, empty until you fill it" },
      { slug: "work", note: "take a job, or issue one" },
      { slug: "money", note: "held, owed and settled" },
      { slug: "network", note: "your edges, as they appear" },
    ],
  },
  {
    id: "working", tag: "03 · HOLDING", name: "Once you hold your first job",
    how: "Taking one job opens the places that only exist because two people are working.",
    hue: "var(--color-d-pr)",
    places: [
      { slug: "inbox", note: "people, societies and everything outside" },
      { slug: "workroom", note: "the room the work happens in" },
      { slug: "analyst", note: "it acts on your instruction, not only answers" },
    ],
  },
  {
    id: "standing", tag: "04 · STANDING", name: "After a delivery both parties ticked",
    how: "One accepted delivery. Nothing here can be reached by saying you are good at something.",
    hue: "var(--color-verified)",
    places: [
      { slug: "societies", note: "apply to rooms that decide who gets in" },
      { slug: "trust", note: "report, and be reported to" },
    ],
  },
  {
    id: "operator", tag: "05 · OPERATOR", name: "Operator",
    how: "Escalation when a job goes wrong, and the places that match people rather than work.",
    hue: "var(--color-brand)", paid: "operator", price: PRICE_OF.operator.label,
    places: [
      { slug: "clerk", note: "on your calls, and drafting from them" },
      { slug: "life", note: "the matching place" },
    ],
  },
  {
    id: "house", tag: "06 · HOUSE", name: "House",
    how: "The two places that act on your business without being asked.",
    hue: "var(--color-d-cp)", paid: "house", price: PRICE_OF.house.label,
    places: [
      { slug: "seo", note: "your own figures, read and turned into jobs" },
      { slug: "flows", note: "build it once, watch it run" },
    ],
  },
];

export interface Reached {
  stage: StageId;
  reached: boolean;
  /** a stage that is DONE rather than merely reached — drawn with a tick */
  done: boolean;
  detail: string;
}

export function progressFor(handle = ME): Reached[] {
  const m = MEMBER_BY_HANDLE[handle];
  const s = standingOf(handle);
  const holds = BRICKS.some((b) => b.holder === handle);
  const accepted = s.delivered > 0;
  const tier: Tier = m?.tier ?? "standard";

  const checked = !!m?.identityVerified;
  const onboarded = !!m;

  const raw: Reached[] = [
    { stage: "start", reached: true, done: onboarded, detail: onboarded ? "six answers given" : "not started" },
    { stage: "checked", reached: checked, done: checked, detail: checked ? "identity checked" : "two minutes, not done yet" },
    { stage: "working", reached: holds, done: holds, detail: holds ? `${BRICKS.filter((b) => b.holder === handle).length} held` : "no job held yet" },
    { stage: "standing", reached: accepted, done: accepted, detail: accepted ? `${s.delivered} accepted` : "nothing accepted yet" },
    { stage: "operator", reached: tier !== "standard", done: tier !== "standard", detail: tier === "standard" ? "not on Operator" : "on Operator" },
    { stage: "house", reached: tier === "house", done: tier === "house", detail: tier === "house" ? "on House" : "not on House" },
  ];

  /* A PROGRESSION IS MONOTONE, and the first render proved why it has to be
     enforced rather than assumed: the switcher showed stage 2 locked and stage 3
     reached, which cannot happen — you do not hold forty jobs without having
     passed the check. Reaching a later stage is proof you passed the earlier
     ones, so a later `reached` back-fills every one before it. */
  for (let i = raw.length - 2; i >= 0; i--) {
    if (raw[i + 1].reached && !raw[i].reached) {
      raw[i] = { ...raw[i], reached: true, done: true, detail: `${raw[i].detail} — implied by what you have since done` };
    }
  }
  return raw;
}
