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

/* ⛔ ROUND 23 · G2 · WHY IT WAS REFUSED, AS A KIND RATHER THAN A SENTENCE.
   *The first version left a route deciding its status code by grepping the
   refusal's PROSE — so the day a sentence was reworded the status changed with
   it, silently, and the gate that asserted 403 went red for a wording.*
   **A permission model that is legible only as English is not a model.** */
export type Why =
  | "nobody"     /* there is no session — nobody is acting */
  | "not-yours"  /* you are acting, and this is not yours to act on */
  | "not-here"   /* the thing named is not in the record */
  | "refused";   /* the record itself said no */

export interface Did {
  ok: boolean;
  /** set on a refusal, and only on a refusal */
  why?: Why;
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

/** ⛔ NOTHING MOVED, AND THE SENTENCE SAYS WHAT WOULD MAKE IT MOVE (§G11) —
 *  with the KIND beside it, so a caller can answer without reading English. */
export const refused = (says: string, why: Why = "refused"): Did => ({ ok: false, says, why });

/** every caller maps the kind the same way, in one place */
export const statusOf = (why: Why | undefined): number =>
  why === "nobody" ? 401 : why === "not-yours" ? 403 : why === "not-here" ? 404 : 400;
