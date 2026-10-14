/* ─── ROUND 27 · K2 · WHO MAY DECIDE A DISPUTE, AND THE ANSWER IS NOT US ────

   > # ⛔ **THE MONEY DESIGN'S GOVERNING SENTENCE: PANTARA IS NEVER THE RELEASE AUTHORITY, FOR ANY KIND, EVER.**
   > **The brief's ruling, verbatim: "A disputed hold therefore needs a named
   > decider, and the desk will not invent one. Build the mechanism with the
   > authority as a parameter; leave the parameter empty and say so on screen."**

   ⛔ **THIS FILE IS THAT PARAMETER, AND IT IS EMPTY.** *Not a default of
   `"pantara"`, which would be the product quietly appointing itself. Not a
   `TODO`, which is a note. **A declared list with one member in it and a
   sentence saying what is missing** — the shape `lib/asked.ts` uses for the
   questions the door does not ask, and `scripts/me.mjs` for its exemptions.*

   ── ⛔ THE ONE AUTHORITY THAT EXISTS TODAY, AND WHY IT IS NOT A CHEAT ───────

   **BOTH PARTIES AGREEING IS AN AUTHORITY.** *It appoints nobody: the money
   moves because the two people whose money it is have said the same thing about
   it.* ⚑ **It is also the only one this product can honestly offer before he
   rules**, and it is not a small one — most disputes are a disagreement that
   ends in an agreement, and the mechanism for that is the mechanism for all of
   them with a different signature on the last line.

   ⛔ **WHAT IS MISSING IS THE CASE WHERE THEY DO NOT AGREE**, and that is the
   case that needs a name. *A third party, an arbitrator, a named panel, a term
   in the Clerk's contract — every one of those is a decision about what this
   company is, and it is his.*                                              */

/** ⛔ WHO MAY DECIDE. One entry, and the second is his to add. */
export const AUTHORITIES = [
  {
    id: "both",
    name: "Both parties",
    /** what has to be true before this authority can act */
    needs: "the issuer and the holder have said the same thing about the same job",
    /** ⛔ WHY IT APPOINTS NOBODY. */
    why: "The money moves because the two people whose money it is agree about it. Pantara decides nothing.",
  },
] as const;

export type AuthorityId = typeof AUTHORITIES[number]["id"];

/* ─── ⛔ AND THE HOLE, STATED AS A VALUE RATHER THAN A COMMENT ──────────────
   *A missing authority that lives only in prose is a missing authority nobody
   renders. This is read by `/brick/[code]` and printed where a member would
   look for it.* */
export const UNDECIDED = {
  /** ⛔ WHAT CANNOT HAPPEN YET, in the words a member would use. */
  says: "When the two of you do not agree, nothing here moves the money.",
  /** ⛔ AND WHAT WOULD MAKE IT MOVE — §G11's rule, applied to a missing feature
   *  rather than to a refused act. */
  needs: "Pantara is never the authority on a release, so somebody outside the job has to be named — an arbitrator, a panel, or a term in the contract that says who. That is not a decision a builder may take.",
  /** who it is waiting on, so the surface does not imply it is coming soon */
  waitingOn: "the founder",
} as const;

/* ─── THE THREE OUTCOMES ───────────────────────────────────────────────────
   ⛔ **`split` IS NOT A THIRD KIND OF ROW.** *It is two rows — a refund and a
   release — which is the row's own requirement: "a partial resolution writes
   two rows, not one adjusted figure."* **An adjusted figure is a number
   somebody changed; two rows are two movements, each with a direction, an
   amount and a cause.** */
export type Outcome = "issuer" | "holder" | "split";

export const OUTCOME: Record<Outcome, { name: string; says: string }> = {
  issuer: { name: "Back to the issuer", says: "The work was not delivered as agreed and the money goes back." },
  holder: { name: "On to the holder", says: "The work stands and the money is released." },
  split:  { name: "Split it", says: "Part of it stands. Two rows: what goes back, and what is released." },
};

/** ⛔ WHAT THE TWO SAID, AND WHETHER IT IS THE SAME THING.
 *
 *  ⚑ **A SPLIT ONLY AGREES WITH A SPLIT AT THE SAME FIGURE.** *"Give them half"
 *  and "give them a third" are two different sentences about the same money,
 *  and treating them as agreement would be the product picking one.* */
export function agreed(
  a: { outcome: Outcome; back: number } | null,
  b: { outcome: Outcome; back: number } | null,
): { outcome: Outcome; back: number } | null {
  if (!a || !b) return null;
  if (a.outcome !== b.outcome) return null;
  if (a.outcome === "split" && a.back !== b.back) return null;
  return a;
}
