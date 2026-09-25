"use server";
/* ─── ROUND 39 · N2 · “I put my registration on my own record.” ─────────────

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "a declared number gets recorded but opens nothing until confirmed."**
   > *And on who: **"somebody else must confirm it."***

   ⛔ **THERE WAS NO WAY TO DO THIS AND THE PRODUCT TOLD MEMBERS TO DO IT.**
   *Driven 2026-09-25: the take-refusal on a licensed field said its way out was
   "A registered credential on your profile"; the record loader hardcoded an
   empty list for every account that walked in; and `changeAboutYourself`
   refused the field by name — "Verification, credentials and your tier are the
   platform's own".* **Three statements of one rule, and the rule was that
   nobody could.**

   ⛑ **THIS IS THE FIRST HALF OF HIS RULING AND ONLY THE FIRST HALF.** *The row
   is written with `confirmed_at` null and nothing in this act — or anywhere in
   this product — can set it.* **The check constraint on the table makes the
   other half structural rather than a habit: a confirmation needs a confirmer,
   and the confirmer may not be the member.**

   ⚑ **IT FOLLOWS `namePayoutDestination` DELIBERATELY** — *same shape, same
   sentence at the end: the act says what is still missing rather than letting
   the member think they are done.* ⛔ **`BRIEF-39`: follow the distinction money
   leaving the product is already built on, rather than invent one.**       */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { refreshMembers } from "@/lib/db/members";
import { fieldOf, NOT_CONFIRMED } from "@/lib/registrations";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function declareARegistration(number: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no record to put it on.", "nobody");
  /* ⛔ A CHECK STOPS AN ACT, NEVER A READ — `_shape.ts` carries the sentence. */
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const n = String(number ?? "").trim().replace(/\s+/g, " ");
  if (n.length < 4) return refused("Put in the registration number as the register issues it — “SRA 123456” is the shape.", "refused");
  if (n.length > 60) return refused("That is longer than any register issues. Put in the number, not the letter it came in.", "refused");

  /* ⛔ THE FIELD IS READ OFF THE ISSUER, NOT ASKED FOR. *`escalation.ts` has
     always matched on the issuer rather than on the string, and asking a member
     to also pick a field would be two chances to disagree with one another.*
     ⚑ **An unrecognised issuer is kept anyway** — a claim nobody can place is
     still the member's claim, and refusing it would be this product deciding
     which registers exist. */
  const field = fieldOf(n);

  /* ⛔ THE GUARD IS THE STATEMENT. *`on conflict do nothing` against
     `member_registrations_once` means declaring the same number twice writes
     nothing and says so — rather than an `if` above the call that races.* */
  const rows = await sql<{ id: string }>(
    `insert into member_registrations (id, member_id, field, number, declared_at)
     values ($1::uuid, $2::uuid, $3::text, $4::text, $5::bigint)
     on conflict (member_id, number) do nothing
     returning id::text as id`,
    [uuidv7(Date.now()), who.id, field, n, Date.now()]);

  if (!rows.length) return refused("That number is already on your record.", "refused");
  refreshMembers();

  /* ⛔ AND IT SAYS WHAT IS STILL MISSING. *§G11 outside the GEO module, and the
     half-success owes the same sentence a refusal does.* */
  return did(
    `On your record — ${n}. ${NOT_CONFIRMED.clears}`,
    `member_registrations[${n}]`,
    { number: n, field, confirmed: false }, `/record/${who.handle}`);
}
