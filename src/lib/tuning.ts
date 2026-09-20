/* ─── ROUND 15 · §M8 · REFUSAL AND TUNING ────────────────────────────────────

   THE MANIFEST'S OWN ADMISSION, AND IT WAS HALF A SENTENCE TOO KIND:
   *"A vertical can be dismissed. The reason is not yet applied to future
   detection."* The control that did the dismissing was an `ActBtn` labelled
   `Not relevant`, and the pill it left behind read

       Hidden — it will not be suggested again

   which is the second half of that manifest line written as though it were
   already true. Nothing was stored, nothing was read, and the same pair came
   back on the next load in the same position.

   ⛔ AND THE LABEL IS WHY IT COULD NEVER HAVE WORKED. `relevant` names nothing
   `verticals()` knows. That detector matches on a FIELD, on a PERSON's accepted
   deliveries, on one of YOUR OWN open jobs, and it ranks a pair with no shared
   counterparty first. Those four are the whole of its reasoning. A refusal the
   detector cannot say back to itself has nowhere to go, so it goes in a drawer,
   and the drawer is the black box — the thing that closes with a thank-you and
   changes nothing you can see.

   ⚑ THE USEFUL HALF, TAKEN FROM NETFLIX AND FROM NOTHING ELSE ON THAT PRODUCT:
   THE CONSEQUENCE IS THE LABEL. A thumbs-down there says *fewer titles like
   this* before you press it. What is refused here is the rest of that pattern —
   the panel that closes over a row which looks exactly as it did. So a ground
   states what it takes BEFORE you take it, the cards it takes turn over in
   front of you, and every one of them can be lifted from where it went.

   ⛔ AND A GROUND THAT TAKES NOTHING ELSE SAYS SO. That is the case products
   leave out, and it is the case that earns the other three: "this one, and
   nobody else here" is a true answer, and a reader who is told it once believes
   the count the next time it is four.

   Stored in the browser beside the rail and the acceptance declaration, for the
   reason `accept.ts` already gives: what somebody wants suggested is a
   preference, and no other member has to verify a word of it.                 */

import { MEMBER_BY_HANDLE } from "./seed";
import { DOMAIN_BY_ID } from "./taxonomy";
import type { Vertical } from "./network";
import type { DomainId } from "./types";

export const TUNE_KEY = "pantara.network.tuning.v1";

/** The four grounds, and they are the detector's four inputs. */
export type Ground = "field" | "person" | "job" | "bridge";

export interface Refusal {
  ground: Ground;
  /** every input the detector used, frozen at the moment of refusal, so a
      ground can be read back and named long after the card is gone */
  who: string;
  domain: DomainId;
  job: string | null;
  at: number;
}

export const GROUNDS: Ground[] = ["field", "person", "job", "bridge"];

/** ⛔ FOUND BY DRIVING, AND IT IS THE FAULT THIS WHOLE LINE IS ABOUT.
    All four grounds were offered on every card, and two of them cannot bite on
    every card: `bridge` matches a pair who share nobody, and `job` needs the
    suggestion to have been raised for one of yours. Press `Too far out` on a
    pair you DO share somebody with and the card turned over, the bar counted
    it — and the next load brought it straight back, since the stored ground
    matched nothing. A control that reports a change it did not make is exactly
    what the old `Not relevant` was, rebuilt one layer down.

    A ground that cannot apply is not offered. */
export function groundsFor(v: Vertical): Ground[] {
  return GROUNDS.filter((g) =>
    g === "job" ? !!v.myBrick
    : g === "bridge" ? v.bridging
    : true);
}

export function refusalFor(v: Vertical, ground: Ground, at: number): Refusal {
  return { ground, who: v.who, domain: v.domain, job: v.myBrick, at };
}

/** Does a standing refusal take this suggestion? */
export function suppresses(r: Refusal, v: Vertical): boolean {
  if (r.ground === "field") return v.domain === r.domain;
  if (r.ground === "person") return v.who === r.who;
  if (r.ground === "job") return !!r.job && v.myBrick === r.job;
  return v.bridging;
}

export interface Tuned { kept: Vertical[]; dropped: { v: Vertical; by: Refusal }[] }

/** ⛔ THE ONE READER, AND IT RUNS ON EVERY DETECTION PASS. `verticals()` is
    recomputed by the server on each load; this filters that fresh output, so a
    ground refused on Tuesday is still shaping what the detector hands over on
    Friday. That is the whole of "applied to future detection", and it is
    checkable by reloading the page. */
export function tune(list: Vertical[], refusals: Refusal[]): Tuned {
  const kept: Vertical[] = [];
  const dropped: { v: Vertical; by: Refusal }[] = [];
  for (const v of list) {
    const by = refusals.find((r) => suppresses(r, v));
    if (by) dropped.push({ v, by });
    else kept.push(v);
  }
  return { kept, dropped };
}

/** How many OTHER cards on screen this ground would also take. The number the
    label is built from, counted against what the reader is looking at rather
    than against the whole seed — a consequence you cannot see is not one. */
export function alsoTakes(list: Vertical[], v: Vertical, ground: Ground): Vertical[] {
  const r = refusalFor(v, ground, 0);
  return list.filter((x) => x !== v && suppresses(r, x));
}

const nameOf = (h: string) => MEMBER_BY_HANDLE[h]?.name ?? h;

/** The button's own words. Short, because it sits on a 300px card. */
export function groundLabel(v: Vertical, ground: Ground): string {
  if (ground === "field") return `Wrong field`;
  if (ground === "person") return `Wrong person`;
  if (ground === "job") return v.myBrick ? `${v.myBrick} is covered` : `That job is covered`;
  return `Too far out`;
}

/** ⛔ THE CONSEQUENCE, WRITTEN OUT, BEFORE THE PRESS. One sentence, and it
    counts what is on screen. The zero case is written on purpose. */
export function consequence(list: Vertical[], v: Vertical, ground: Ground): string {
  const n = alsoTakes(list, v, ground).length;
  const more = n === 1 ? "and one more" : `and ${n} more`;
  if (ground === "field") {
    const d = DOMAIN_BY_ID[v.domain]?.name ?? v.domain;
    return n === 0
      ? `Takes this one. Nothing else here is ${d}, and you will not be sent ${d} again.`
      : `Takes this ${more} in ${d}, and you will not be sent ${d} again.`;
  }
  if (ground === "person") {
    return n === 0
      ? `Takes this one. Nobody else here is ${nameOf(v.who)}.`
      : `Takes this ${more} naming ${nameOf(v.who)}.`;
  }
  if (ground === "job") {
    const j = v.myBrick ?? "that job";
    return n === 0
      ? `Takes this one. Nothing else here was raised for ${j}.`
      : `Takes this ${more} raised for ${j}.`;
  }
  return n === 0
    ? `Takes this one. Everybody else here shares somebody with you.`
    : `Takes this ${more} where you share nobody.`;
}

/** What a standing ground is called once it is in force, for the bar that lets
    you lift it. The same four facts, in the past tense. */
export function standingLabel(r: Refusal): string {
  if (r.ground === "field") return DOMAIN_BY_ID[r.domain]?.name ?? r.domain;
  if (r.ground === "person") return nameOf(r.who);
  if (r.ground === "job") return r.job ?? "a job you closed";
  return "People you share nobody with";
}

/* ── The browser's copy ──────────────────────────────────────────────────── */

export function readRefusals(): Refusal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(TUNE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    /* a stored ground from an older shape is dropped rather than trusted */
    return parsed.filter((r: Refusal) => r && GROUNDS.includes(r.ground));
  } catch { return []; }
}

export function writeRefusals(rs: Refusal[]) {
  try { window.localStorage.setItem(TUNE_KEY, JSON.stringify(rs)); } catch { /* private window */ }
}
