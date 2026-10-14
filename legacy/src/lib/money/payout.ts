/* ─── ROUND 27 · K3 · THE PARTNER THAT PAYS PEOPLE, AND THERE ISN'T ONE ─────

   > # ⛔ **THE ROW'S OWN WARNING, AND IT IS THE REASON THIS FILE REFUSES RATHER THAN INTEGRATES:**
   > **"A marketplace that only takes card payments and one that pays money out
   > to third parties are different regulated products, with different partners
   > and different onboarding."** *That is not a library choice. It is a
   > decision about what company this is, and the builder does not take it.*

   ⛔ **SO THE WHOLE OUTBOUND MECHANISM IS BUILT AND THE PARTNER IS A NAMED
   ENVIRONMENT VARIABLE THAT IS NOT SET** — `lib/db/mail.ts`'s shape exactly,
   for exactly the same reason. *He places the values; the builder reads no key
   and none is committed.*

   ⚑ **AND WITHOUT ONE, THE PRODUCT SAYS SO AT EVERY POINT A MEMBER WOULD
   OTHERWISE BE MISLED** — when they name a destination, when they ask to be
   paid, and **before they take paid work**, which is the row's own requirement
   and the only one of the three that arrives in time to be useful.

   ── ⛔ WHY "PROVED, NOT TYPED" IS A COLUMN AND NOT A VALIDATOR ──────────────

   **A typed account number is a string a member believes. A proved one is a
   string a partner has confirmed belongs to them.** *No amount of checksum
   arithmetic turns the first into the second — a valid IBAN for somebody else's
   account is valid.* **So `proved_at` is nullable, an unproved destination can
   never receive, and the only thing that can set it is a partner.**       */

export const PAYOUT_URL = "PANTARA_PAYOUT_URL";
export const PAYOUT_KEY = "PANTARA_PAYOUT_KEY";

/** is there a partner that can prove a destination and send money to it. */
export function payoutConfigured(): boolean {
  return !!process.env[PAYOUT_URL] && !!process.env[PAYOUT_KEY];
}

/** ⛔ THE SENTENCE, IN ONE PLACE, because three surfaces say it and a product
 *  that says it three ways has said it none. */
/* ⛔ ROUND 38 · N5 · `needs` NAMED THE TWO VARIABLES AND A MEMBER READ THEM.
   *It was written for the person who can set them, and rendered at the person
   who cannot: `WhereYouArePaid` puts it under the money panel of every account
   on the platform.* **A member cannot act on a variable name — they cannot
   even see the machine it would be set on — so to them it is noise that reads
   like a leak.**
   ⛑ **THE DETAIL IS NOT DELETED, IT IS MOVED**, which is the row's END word
   for word: the person who can fix it still gets every one of those, somewhere
   a member is not. **`lib/settings.ts` is that somewhere** — it imports the two
   consts below rather than retyping them, and `/faults` renders it behind
   `isHouse`. ⚑ *So there is still exactly ONE home for each name.* */
export const NO_PARTNER = {
  says: "No payments partner is connected, so nothing can be paid out yet.",
  needs: "Paying money out to third parties is a different regulated product from taking it in — a different partner and different onboarding, and this install has not connected one.",
  waitingOn: "the founder",
} as const;

/** ⛔ THE STATES A PAYOUT CAN BE IN, AND A FAILURE IS ONE OF THEM.
 *
 *  > **THE ROW: "a failed payout is ITS OWN STATE WITH ITS OWN ROW, never a
 *  > silent retry."** *A silent retry is a product that cannot tell "we are
 *  > trying" from "we gave up", and a member watching for money is the person
 *  > least able to wait for the difference.* */
export const PAYOUT_STATE = {
  asked:   { name: "Asked for", says: "You asked. It has not left yet." },
  sent:    { name: "Sent", says: "It left, to the destination named on the row." },
  failed:  { name: "Failed", says: "The partner could not pay it. It is not lost and it has not been retried — the row says what happened." },
  refused: { name: "Refused", says: "It was not attempted, and the row says why." },
} as const;

export type PayoutState = keyof typeof PAYOUT_STATE;

/** ⛔ CAN THIS MEMBER BE PAID AT ALL, AND IF NOT, WHAT WOULD FIX IT.
 *
 *  ⚑ **ONE FUNCTION, SO THE THREE SURFACES CANNOT DISAGREE.** *The Market's
 *  refusal before you take paid work, the Money tab's panel, and the payout act
 *  all ask this, and the row requires that the first of them exists.* */
export function canBePaid(dest: { provedAt: number | null } | null): { ok: boolean; rule: string; why: string; clears: string } | null {
  if (!payoutConfigured())
    return { rule: "No payments partner", why: NO_PARTNER.says, clears: `${NO_PARTNER.needs} Waiting on ${NO_PARTNER.waitingOn}.`, ok: false };
  if (!dest)
    return { rule: "Nowhere to be paid", why: "There is no payout destination on your account, so finished work has nowhere to go.", clears: "Add one on your money page and prove it", ok: false };
  if (dest.provedAt === null)
    return { rule: "Destination not proved", why: "The destination on your account has not been proved, and an unproved destination cannot receive money.", clears: "Prove it with the partner on your money page", ok: false };
  return null;
}
