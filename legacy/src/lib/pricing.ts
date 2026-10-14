/* ⛔ ONE PRICE, IN ONE PLACE.

   An agent found Operator and House priced twice, product-wide and 41% and 78%
   apart: /premium said £34 and £180, while the switcher and both House gates
   said £48 and £320. A product that quotes two prices for the same thing is not
   making a mistake about a number, it is making a mistake about what it is.

   Every surface that names a price reads it from here. */
export const PRICE_OF = {
  standard: { amount: 0, label: "Free, and whole", per: "and whole", short: "Free" },
  operator: { amount: 48, label: "£48 a month", per: "a month", short: "£48" },
  house: { amount: 320, label: "£320 a month", per: "a month", short: "£320" },
} as const;

export type PaidTier = keyof typeof PRICE_OF;

/* ─── ROUND 39 · N1 · AND WHETHER A PLAN CAN MOVE AT ALL ────────────────────

   > # ⛔ **THE CONTROL THAT SELLS A PLAN CONFIRMED A CHARGE NOBODY MADE.**
   > *`Switch.tsx`'s confirm handler closed its own dialog and flipped screen
   > state — that was its entire body — and the screen then read* **"Moving to
   > Operator — it starts on the 1st"**, *after a dialog that had said "It starts
   > on the 1st and is charged monthly from then".* ⛔ **Nothing in this product
   > can move a plan.** *Driven 2026-09-25: every `set tier` in the tree is a
   > founder-run command-line script, every hit in `src/server/` only READS the
   > column, and there is no payment rail at all.*

   ⛔ **SO THE CONDITION IS NOT AN ENVIRONMENT VARIABLE, AND THAT IS DELIBERATE.**
   *A `PANTARA_BILLING_URL` here would be a fact invented to look like the
   money-out path, and the day somebody set it this control would start lying
   again with nothing else built.* **What is missing is an ACT, which is a
   property of this tree and not of its environment** — so this function is
   honest about being unconditional, and says in one place what would change it.

   ⚑ **IT FOLLOWS `canBePaid` RATHER THAN RESTATING IT.** *Same shape — one
   function, one sentence object, so the surfaces cannot disagree — and a
   different fact: that one is about money LEAVING to a third party, this one is
   about a plan moving in either direction.* ⛔ **`BRIEF-39`'s own trap: a second
   way of saying the same thing is the fault, not the fix.**                */
export const NO_PLAN_MOVE = {
  says: "A plan cannot be started or stopped yet.",
  /* ⛔ NO PRICE IS TYPED HERE. *`PRICE_OF` above is the one price table, written
     after two plans were found priced twice and 41% and 78% apart.* */
  needs: "Moving between plans charges money or stops charging it, and this product has no payments partner connected to do either — so nothing here can move your account, in either direction.",
  waitingOn: "the founder",
} as const;

/** ⛔ CAN THIS ACCOUNT'S PLAN MOVE, AND IF NOT, WHAT WOULD FIX IT.
 *
 *  **Returns `null` when a plan CAN move, exactly as `canBePaid` does** — so
 *  the day the act exists, deleting the first line is the whole change and
 *  every surface follows at once.
 *  ⛒ *`G11` outside the GEO module: a refusal says what would make it pass.* */
export function canMovePlan(): { ok: boolean; rule: string; why: string; clears: string } | null {
  /* ⛔ THE ONE LINE THAT MAKES THIS TRUE TODAY. *Delete it when an act exists
     that writes the plan column behind a payments partner — and not before.* */
  return { ok: false, rule: "No payments partner", why: NO_PLAN_MOVE.says, clears: `${NO_PLAN_MOVE.needs} Waiting on ${NO_PLAN_MOVE.waitingOn}.` };
}
