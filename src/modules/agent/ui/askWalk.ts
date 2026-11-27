// Where a member is in the questions panel (AskChips): which question shows, what was picked and what was typed. Pure, so a walk through
// the questions is tested without a browser, and kept by the questions themselves, not by the turn that drew them (client call 2026-11-26,
// 26:39 to 27:06: "There was eight questions. I did two ... and then I can't answer the third question, why?"). The chat swaps the turn it
// streamed for the stored one when the reply ends (a new id), and a new conversation's first reply draws the whole Studio again under its
// conversation; each time the panel started over at question 1 with every pick gone, under the member's hand.
import { togglePick } from "../ask";

export type Question = { q: string; options: string[]; multi?: boolean };
export type Walk = { at: number; picked: Record<number, string[]>; other: Record<number, string> };
export const START: Walk = { at: 0, picked: {}, other: {} };

export const answered = (w: Walk, k: number) => !!(w.picked[k]?.length || w.other[k]?.trim());
export const doneOf = (qs: Question[], w: Walk) => qs.filter((_, k) => answered(w, k)).length;
/** The next question still open after the one shown, else the first still open; none: every question has its answer. */
export const nextOpen = (qs: Question[], w: Walk): number | undefined => [...qs.keys()].find((j) => j > w.at && !answered(w, j)) ?? [...qs.keys()].find((j) => !answered(w, j));
export const goTo = (qs: Question[], w: Walk, k: number): Walk => ({ ...w, at: Math.max(0, Math.min(qs.length - 1, k)) });

/** A press on an option: a several-answer question stays; a one-answer question keeps that pick (dropping what was typed) and moves on to the
 *  next open question. `all` says every question is answered, so the panel's Send takes the focus. */
export function pickIn(qs: Question[], w: Walk, o: string): { walk: Walk; all: boolean } {
  const x = qs[w.at]!;
  const picked = { ...w.picked, [w.at]: togglePick(w.picked[w.at] ?? [], o, x.multi) };
  if (x.multi) return { walk: { ...w, picked }, all: false };
  const next = { ...w, picked, other: { ...w.other, [w.at]: "" } };
  const k = nextOpen(qs, next);
  return k === undefined ? { walk: next, all: true } : { walk: { ...next, at: k }, all: false };
}

/** Words typed as the answer: on a one-answer question they replace the pick. */
export function typeIn(qs: Question[], w: Walk, v: string): Walk {
  const x = qs[w.at]!;
  return { ...w, other: { ...w.other, [w.at]: v }, picked: !x.multi && v.trim() ? { ...w.picked, [w.at]: [] } : w.picked };
}

/** Moving on from typed words (Enter): to the next open question, or `all` when none is left. */
export function onwardFrom(qs: Question[], w: Walk): { walk: Walk; all: boolean } {
  const k = nextOpen(qs, w);
  return k === undefined ? { walk: w, all: true } : { walk: { ...w, at: k }, all: false };
}

/** A panel's questions as one key: the same questions drawn again, under a new turn id or a new instance of the chat, are the same walk. */
export const walkKey = (qs: Question[], scope = "") => `${scope}␝${qs.map((x) => `${x.q}␟${x.options.join("␞")}${x.multi ? "␟+" : ""}`).join("␝")}`;

const KEPT = new Map<string, Walk>();
const KEEP = 24; // a few conversations' worth; the oldest walk goes first
/** The walk kept for these questions, if the member has started one in this tab. */
export const walkOf = (key: string): Walk | undefined => KEPT.get(key);
export function keepWalk(key: string, w: Walk) {
  KEPT.delete(key); KEPT.set(key, w);
  while (KEPT.size > KEEP) KEPT.delete(KEPT.keys().next().value!);
}
/** Answers sent (or the questions skipped): the next time these questions come, they start afresh. */
export const dropWalk = (key: string) => void KEPT.delete(key);
