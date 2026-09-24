"use client";
/* ─── ROUND 30 · M3 · WHAT A REFUSAL LOOKS LIKE ─────────────────────────────

   ⛔ **`.cmp-refused` ALREADY EXISTED AND FOUR SURFACES USED IT — this adds the
   half that was missing, and adds no second style.** *Round 29's rule: use the
   product's own class before you invent one.*

   ⚑ **THE LINK IS A PLAIN `<a>`, NOT `Btn`.** *A refusal is not a control the
   member was reaching for; it is the door out of one that refused. `Btn`'s
   brand fill would put a second primary action on the screen, which `npm run
   job` correctly calls a finding.*

   ⛔ **AT REST IT IS COMPLETE** *(rule 1)* — no transition gates the sentence or
   the link; the row simply appears when state does.                        */
import type { Refusal } from "@/lib/refusal";
import { wayOn } from "@/lib/refusal";

export function Refused({ of }: { of: Refusal | null }) {
  if (!of) return null;
  return (
    <span className="cmp-refused">
      {of.says}
      {of.href && <a className="cmp-refused-way" href={of.href}>{wayOn(of.href)}</a>}
    </span>
  );
}
