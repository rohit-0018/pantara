"use server";
/* ─── ROUND 30 · M3 · “I typed it wrong.” ───────────────────────────────────

   > # ⛔ **THE ADDRESS WAS WRITTEN ONCE AT JOIN AND UPDATED NOWHERE, AND 23 OF THE 26 ACTS REFUSE UNTIL IT IS PROVEN.**
   > *So one typo made a member permanently inert: they could not act, they could
   > not prove the address, and they could not correct it — the only way out was
   > a second account, which is the founder's own complaint from the other
   > direction.*

   ⚑ **AND IT DELIBERATELY DOES NOT CALL `mustBeVerified`.** *Every other writing
   act does. **This is the one act whose whole purpose is to be reachable by
   somebody who cannot verify** — gating it on verification would be the lock
   fitted to its own key.*

   ⛔ **IT CLEARS `verified_at` IN THE SAME STATEMENT THAT MOVES THE ADDRESS.**
   *A member who changes an address they had already proven is unproven again;
   any other order leaves a window where a new address carries an old proof.*

   ⚑ **THE OLD CODES ARE SPENT IN THE SAME TRANSACTION**, which is
   `sendNewCode`'s rule and for the same reason: a code minted for the previous
   address must not open the new one.

   **THE FIVE RULES, IN ONE FILE:** one act, one file, one named transaction ·
   the viewer is read from the session · the guard is the `where` · it returns
   what the surface should show · named after the sentence a member would say. */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { within } from "@/lib/db/limit";
import { deliverCode } from "@/lib/db/mail";
import { hashSecret, mintCode, CODE_TTL_MS } from "@/lib/db/secret";
import { now } from "@/lib/clock";
import { did, refused, type Did } from "./_shape";

export async function changeYourAddress(typed: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no account to move.", "nobody");

  const email = String(typed ?? "").trim().toLowerCase();
  /* ⚑ THE SAME SHAPE TEST THE DOOR MAKES, AND NO STRICTER. *A regular
     expression that is cleverer than the door's is a regular expression that
     refuses an address the door accepted.* */
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return refused("That does not look like an address. Nothing was changed.", "refused");

  /* ⛔ A CAP, BECAUSE THIS SENDS MAIL. *The same one `sendNewCode` uses: a
     member moving their address six times in fifteen minutes has a problem the
     seventh move will not solve.* */
  const gate = await within("code", who.handle, "signed-in");
  if (!gate.ok) return refused(gate.says, "refused");

  const at = now();
  const code = mintCode();

  const moved = await tx(async (q) => {
    /* ⛔ THE GUARD IS THE `where`: the row must be this member's, and the
       address must not already belong to somebody else. *`credentials.email` is
       `unique` (`0015`), so the second half is also enforced one level down —
       this makes the refusal a sentence rather than a constraint violation.* */
    const taken = await q<{ n: number }>(
      `select count(*)::int as n from credentials where email = $1::text and member_id <> $2::uuid`,
      [email, who.id]);
    if (taken[0].n) return "taken";

    const rows = await q<{ email: string }>(
      `update credentials set email = $1::text, verified_at = null
        where member_id = $2::uuid returning email`, [email, who.id]);
    if (!rows.length) return null;

    await q(`update email_codes set used_at = $1::bigint where member_id = $2::uuid and used_at is null`, [at, who.id]);
    await q(
      `insert into email_codes (id, member_id, code_hash, expires_at, created_at, purpose)
       values (gen_random_uuid(), $1::uuid, $2::text, $3::bigint, $4::bigint, 'verify')`,
      /* ⚑ THE TTL IS `secret.ts`'s, not a number respelled here. */
      [who.id, hashSecret(code), at + CODE_TTL_MS, at]);
    return rows[0].email;
  }).catch(() => null);

  if (moved === "taken")
    return refused("An account already uses that address. If it is yours, sign in to it instead.", "refused", "/enter");
  if (!moved) return refused("The record refused it — the address is unchanged.", "refused");

  /* ⛔ AND WHAT THE MAIL LAYER SAID, NOT WHAT THIS ACT HOPES. *The same fault
     `joinPantara` carried: it awaited delivery and then asserted it.* */
  const sent = await deliverCode(email, code);
  return did(`The address is ${email} now, and it is unproven until you enter the code. ${sent.says}`,
    `credentials[${who.handle}]`, { email, sent: sent.ok }, "/verify");
}
