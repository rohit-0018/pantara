/* ─── ROUND 39 · N2 · DECLARED, AND CONFIRMED, ARE TWO DIFFERENT LISTS ──────

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "a declared number gets recorded but opens nothing until confirmed."**
   > *And on who: **"somebody else must confirm it."***

   ⛔ **THIS FILE EXISTS SO NO SURFACE HAS TO REMEMBER THE DIFFERENCE.** *Before
   it, `Member.credentials` was `string[]` and six call sites each decided for
   themselves what that meant — the take-refusal read it as a licence, the trust
   score read it as a filled ground, the record page printed it as a fact.*
   **Two of those three were wrong and nothing could see it.**

   ⛑ **`declared` IS FOR SHOWING. `confirmed` IS FOR OPENING.** *That is the
   whole rule, and the names are the enforcement: a reader now has to type which
   one it meant.*

   ⚑ **AND THE PRODUCT ALREADY WORKS THIS WAY WHERE MONEY IS CONCERNED** —
   `lib/money/payout.ts`'s own note: *a valid account number for somebody else
   is still valid*, so `proved_at` stays null until a partner sets it. **The
   same sentence is true of a registration and `BRIEF-39` says to follow it
   rather than invent a second shape.**                                    */
import type { Member, Registration } from "./types";

/** ⛔ EVERYTHING THE MEMBER HAS PUT ON THEIR OWN RECORD. *Kept, readable back,
 *  and shown — which is the first half of his ruling.* */
export const declared = (m: Pick<Member, "registrations">): Registration[] => m.registrations;

/** ⛔ ONLY THE ONES SOMEBODY OTHER THAN THE MEMBER HAS CHECKED. *The ONLY list
 *  that may open anything, move a score, or clear a licensed field.*
 *  ⚑ **It is empty for every member in this product today**, seeded and typed
 *  alike, because nothing writes `confirmed_at` — and that is the state the
 *  ruling describes rather than a fault. */
export const confirmed = (m: Pick<Member, "registrations">): Registration[] =>
  m.registrations.filter((r) => r.confirmedAt !== null);

/** ⛒ WHAT EVERY SURFACE SAYS ABOUT AN UNCONFIRMED ONE, IN ONE PLACE.
 *  *`ROUND-17`: a rule stated in four files grows four arguments for itself.*
 *  **The record, the refusal and the trust card all read this.** */
export const NOT_CONFIRMED = {
  mark: "Their own claim",
  /* addressed to a stranger reading somebody else's record, because that is who
     reads a public figure most — `trust.ts`'s own rule about refusals */
  says: "Put here by the member. Nobody else has checked it against the register.",
  /* ⛔ AND IT NAMES WHAT WOULD LIFT IT — `G11` outside the GEO module. ⚑ WHO may
     confirm is not settled and this sentence deliberately does not say. */
  clears: "Somebody other than the member has to check it against the register. Nothing in Pantara does that yet.",
} as const;

/** the same, in the first person, for a member reading their own record */
export const YOUR_OWN = {
  says: "You put this here. Nobody else has checked it, so it opens nothing yet.",
} as const;

/** ⛔ A LIST OF STRINGS A FIXTURE DEALT, AS WHAT THEY ACTUALLY ARE: CLAIMS.
 *
 *  ⛒ **IT TAKES NO DRAW AND IT MUST NEVER TAKE ONE.** *`BRIEF-39`'s trap and
 *  `CLAUDE.md` §①'s re-roll landmine are the same rule: the fixture deals a
 *  registration with a coin flip and a pick, and anything keyed to a sequence,
 *  a length or a position is a re-roll waiting for a commit.* **The field is
 *  read off the string's own issuer and the date is a constant, so this
 *  function is a pure rewrap — `npm run seed` is the proof.**
 *
 *  ⚑ *`confirmedAt` is `null` for every one of them, which is not a failure
 *  state: it is what his ruling describes.* */
export function aClaim(numbers: readonly string[], declaredAt: number): Registration[] {
  return numbers.map((number) => ({ number, field: fieldOf(number), declaredAt, confirmedAt: null }));
}

/** ⛔ WHICH LICENSED FIELD A STRING IS CLAIMED FOR, FROM ITS ISSUER.
 *  *`escalation.ts` has always matched on the ISSUER rather than on the string,
 *  and this reads the same way round.* ⚑ **`""` when no issuer is recognised —
 *  a claim nobody can place is still kept and still shown.** */
export function fieldOf(number: string): string {
  const n = number.trim().toUpperCase();
  if (n.startsWith("SRA")) return "sra";
  if (n.startsWith("FCA")) return "fca";
  if (n.startsWith("CREST")) return "audit-firm";
  return "";
}
