import { BRICKS } from "./seed";
import { trustOf } from "./trust";
import type { Brick } from "./types";

/* ─── ROUND 10 · §AL · THE MARKET READS YOUR TRACK RECORD ────────────────────

   HIS ASK: *"In the market, logically following from this, you should have a
   bar to view bricks or blocks your track record allows, if the bar for viewing
   bricks has been set."* And the design question he handed over: *"what a
   member sees when something is there but barred to them — hidden entirely, or
   visible and locked with the bar stated, is a real choice and it is yours."*

   ⛔ THE CHOICE, AND IT IS NOT CLOSE: VISIBLE AND LOCKED, WITH THE BAR STATED.
   Three things in this product already decided it and they all point the same
   way. `BRIEF-4.md` §T: a refusal names the clause it failed. The Life card:
   an outsider gets no count, not a zero. `BRIEF-14`'s locked tiers: a thing you
   may not have is shown AS withheld, with the shape of it.

   And the market makes it sharper than any of those, because **the market has
   a COUNT at the top of it.** A market that silently omits rows has to either
   print a number that disagrees with its own list, or print a smaller number
   and teach every member that what they see is everything there is. Both are
   lies, and the second is the worse one: it is invisible.

   ⚑ AND IT IS THE SAME ARGUMENT THE MARKET HAD ALREADY LOST ONCE. `visible`
   in `market/page.tsx` drops every room-scoped brick a reader is not in and
   keeps a `withheld` COUNT beside the list — a number with no rows. That is
   the hidden-entirely answer, already in the product, already reading as a
   hole. The bar joins it rather than inventing a second behaviour, and both
   are drawn.

   ⛔ WHAT A LOCKED ROW MAY SHOW, AND WHAT IT MAY NOT. It shows the FIELD, the
   money BAND and the bar — everything a member needs to decide whether the bar
   is worth clearing. It does not show the title, the brief, the issuer or the
   criteria, because those are the job and the bar exists to withhold the job.
   A locked row that leaked its title would make the bar decorative.            */

export interface Verdict {
  ok: boolean;
  /** how short they fall, so the row can say it rather than imply it */
  needDelivered: number;
  needStanding: number;
}

export function canView(b: Brick, reader: string): Verdict {
  if (!b.viewBar) return { ok: true, needDelivered: 0, needStanding: 0 };
  if (b.issuer === reader || b.holder === reader) return { ok: true, needDelivered: 0, needStanding: 0 };
  const delivered = BRICKS.filter((x) => x.holder === reader && (x.state === "verified" || x.state === "settled")).length;
  /* ⛔ ROUND 28 · L4 · THE TRUST SCORE, NOT THE POSTERIOR MEAN. *The seeded
     `viewBar.minStanding` range moved from 62–84 to 36–59 in the same act —
     `seed.ts`'s map, above `SOCIETIES`.* **Two scales and one column is how a
     bar comes to mean two things.** */
  const standing = trustOf(reader).score;
  const needDelivered = Math.max(0, b.viewBar.minDelivered - delivered);
  const needStanding = Math.max(0, b.viewBar.minStanding - standing);
  return { ok: needDelivered === 0 && needStanding === 0, needDelivered, needStanding };
}

/** ⛔ §AL2 · WHAT ELSE THIS TOUCHES, IN ONE PLACE SO IT CANNOT DRIFT.
 *  Every surface that lists jobs asks this one function, and every one of them
 *  gets the same answer. The alternative — each list filtering for itself — is
 *  how a job stays hidden on the market and turns up in a search result. */
export function barredFor(reader: string) {
  return BRICKS.filter((b) => b.viewBar && !canView(b, reader).ok);
}
