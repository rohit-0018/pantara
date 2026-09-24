"use server";
/* ─── ROUND 27 · K3 · “This is where I want to be paid.” ────────────────────

   ⛔ **NAMING ONE IS NOT PROVING ONE, AND THE TABLE ENFORCES THE DIFFERENCE.**
   *`proved_at` is null on every row this act writes, and only a partner can set
   it.* **A typed account number is a string a member believes; a proved one is
   a string somebody confirmed belongs to them — no checksum turns the first
   into the second, because a valid IBAN for somebody else's account is valid.**

   ⚑ **AND THE PRODUCT STORES FOUR CHARACTERS OF IT.** *Enough to tell two
   destinations apart, and nothing a leak of this table could be used with.*
   **The reference goes to the partner, which is a regulatory position as much
   as a design one — and with no partner connected, it goes nowhere at all and
   the act says so.**                                                        */
import { sql } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { payoutConfigured, NO_PARTNER } from "@/lib/money/payout";
import { did, refused, type Did, mustBeVerified } from "./_shape";

export async function namePayoutDestination(kind: string, label: string, reference: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in.", "nobody");
  const unproven = mustBeVerified(who);
  if (unproven) return unproven;

  const k = kind === "wallet" ? "wallet" : "bank";
  const name = String(label ?? "").trim();
  const ref = String(reference ?? "").replace(/\s+/g, "");
  if (name.length < 2) return refused("Give it a name you will recognise — “Barclays, current” is enough.", "refused");
  if (ref.length < 6) return refused("The account reference, so the last four can be kept to tell it apart from another.", "refused");

  const tail = ref.slice(-4);
  const rows = await sql<{ id: string }>(
    `insert into payout_destinations (id, member_id, kind, label, tail, added_at)
     values ($1::uuid, $2::uuid, $3::text, $4::text, $5::text, $6::bigint)
     returning id::text as id`,
    [uuidv7(Date.now()), who.id, k, name, tail, Date.now()]);

  if (!rows.length) return refused("The destination could not be written.", "refused");
  /* ⛔ AND THE ACT SAYS WHAT IS STILL MISSING RATHER THAN LETTING THE MEMBER
     THINK THEY ARE DONE. *§G11: a refusal says what would make it pass — and a
     half-success owes the same sentence.* */
  return did(
    payoutConfigured()
      ? `Named — ending ${tail}. It cannot receive anything until the partner proves it is yours.`
      : `Named — ending ${tail}. ${NO_PARTNER.says} Nothing can be proved or paid until one is.`,
    `payout_destinations[${tail}]`, { tail, proved: false }, "/money");
}
