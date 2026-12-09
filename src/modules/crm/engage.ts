// Engage next (design/42 C7, the client's "CPQ engine for CRM"): as a quote engine weighs a customer's past purchases, this weighs each
// contact by what is known of them and says, in words, why they are worth a message now. Computed from rows every time; nothing stored.
import type { Mark } from "./schema";

export type Signals = {
  marks: readonly Mark[];
  /** days since the last thing on their timeline; null when nothing yet */
  quietDays: number | null;
  /** they wrote last and nobody has answered */
  awaiting: boolean;
  /** fields where you and their company fit (verticals) */
  fits: number;
  /** things a mutuals watch found in the last 7 days */
  finds: number;
  /** updates from them or their company in the last 7 days */
  fresh: number;
  /** their company is on Pantara */
  linked: boolean;
};

export type Engage = { score: number; reasons: string[] };

export function engage(s: Signals): Engage {
  let score = 0; const reasons: string[] = [];
  if (s.awaiting) { score += 40; reasons.push("They wrote last and are waiting on you."); }
  if (s.marks.includes("priority")) { score += 25; reasons.push("You marked them priority."); }
  if (s.fresh > 0) { score += Math.min(20, 8 * s.fresh); reasons.push(s.fresh === 1 ? "They had news this week: a reason to write." : `They had ${s.fresh} updates this week.`); }
  if (s.finds > 0) { score += Math.min(18, 9 * s.finds); reasons.push(s.finds === 1 ? "Your watch found a way in this week." : `Your watch found ${s.finds} ways in this week.`); }
  if (s.fits > 0) { score += Math.min(15, 5 * s.fits); reasons.push(s.fits === 1 ? "Their company fits yours in one field." : `Their company fits yours in ${s.fits} fields.`); }
  if (s.quietDays === null) { score += s.marks.length ? 10 : 4; reasons.push("You have not spoken yet."); }
  else if (s.quietDays >= 30) { score += Math.min(20, Math.floor(s.quietDays / 15) * 4); reasons.push(`Quiet for ${s.quietDays} days.`); }
  else if (s.quietDays < 2 && !s.awaiting) score -= 15; // just spoke: let it rest
  if (s.marks.includes("close")) { score += 6; if (s.quietDays !== null && s.quietDays >= 21) reasons.push("A close friend you have not caught up with."); }
  if (s.linked) score += 3;
  return { score: Math.max(0, score), reasons: reasons.slice(0, 3) };
}
