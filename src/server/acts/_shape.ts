/* ─── ROUND 23 · G1 · THE SHAPE EVERY ACT RETURNS ───────────────────────────

   ⛔ **RULE 4: AN ACT RETURNS WHAT THE SURFACE SHOULD NOW SHOW** — *so a write
   nobody can read is impossible to write by construction.* **This is that
   return, and it is the only thing in this directory that is not an act.**

   ⚑ **IT IS A TYPE AND TWO CONSTRUCTORS, NOT A HELPER THAT WRITES.** *Rule 1
   says no act may call another act; a shared SHAPE is not an act, and the gate
   knows the difference because this file contains no statement.*

   ⛔ **A REFUSAL CARRIES THE MEMBER'S OWN WORDS BACK.** *Step ④ of the
   template: "what the member sees when it does not happen — in their own words,
   with their input intact."*                                               */

export interface Did {
  ok: boolean;
  /** what the surface says now — a sentence about the row, never an adjective */
  says: string;
  /** ⛔ WHERE IT CAN BE READ. Step ⑤: if nowhere, the slice is not built. */
  href?: string;
  /** the row, named, in the product's own storage grammar */
  row?: string;
  /** ⛔ WHAT THE SURFACE SHOULD NOW SHOW, AS DATA. *Rule 4 is not a sentence
   *  rule — it is that the act hands back the state the caller must draw, so a
   *  write nobody can read is impossible to write.* A count, a new total, the
   *  id of the thing just made. */
  shows?: Record<string, unknown>;
}

export const did = (says: string, row?: string, shows?: Record<string, unknown>, href?: string): Did =>
  ({ ok: true, says, row, shows, href });

/** ⛔ NOTHING MOVED, AND THE SENTENCE SAYS WHAT WOULD MAKE IT MOVE (§G11). */
export const refused = (says: string): Did => ({ ok: false, says });
