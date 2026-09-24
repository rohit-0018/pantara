"use server";
/* ─── ROUND 25 · J3 · “Here is the code you sent me.” ───────────────────────

   ⛔ **THE CODE EXPIRES, IS SINGLE-USE, AND A WRONG ONE SAYS SO WITHOUT SAYING
   WHETHER THE ADDRESS EXISTS.** *All three are `J3`'s words and all three are
   `WHERE` clauses: `used_at is null`, `expires_at > $now`, and the member comes
   from the SESSION rather than from an address the caller typed.*

   ⚑ **WHICH IS WHY THE ADDRESS IS NOT AN ARGUMENT.** *An act that took one could
   be asked "is there an account at this address" six hundred times a second.
   The viewer is never an argument — rule 2 — and here that rule is the privacy
   property.*

   ⛔ **AND THE COMPARISON IS OVER THE CODES, NOT A LOOKUP BY CODE.** *A code is
   six digits: `where code_hash = $1` is impossible because the hash is salted
   per row, and searching by plaintext would mean storing it.* **So the live
   codes for this member are read and compared in constant time, one at a time.**
   *There are at most a handful — `sendNewCode` spends the old ones.*         */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { secretMatches } from "@/lib/db/secret";
import { did, refused, type Did } from "./_shape";

export async function verifyEmail(code: string): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no address to verify.", "nobody");
  const typed = String(code ?? "").trim();
  if (!/^\d{6}$/.test(typed)) return refused("Six digits, from the email.", "refused");

  return tx(async (q) => {
    const at = Date.now();
    const live = await q<{ id: string; code_hash: string }>(
      /* ⛔ ROUND 27 · K1 · `and purpose = 'verify'` IS THE WHOLE OF THIS EDIT
         AND IT IS THE DIFFERENCE BETWEEN A FEATURE AND A HOLE. *This line read
         EVERY live code for the member. The moment a reset code lands in the
         same table, a member holding one could type it here and have an address
         verified that nobody proved.* */
      `select id::text as id, code_hash from email_codes
        where member_id = $1::uuid and purpose = 'verify'
          and used_at is null and expires_at > $2::bigint
        order by created_at desc`, [who.id, at]);

    const hit = live.find((r) => secretMatches(typed, r.code_hash));
    if (!hit) {
      return refused(
        "That code is wrong, or it has already been used, or it has expired. Ask for another and it will be sent to the address on the account.",
        "refused");
    }

    await q(`update email_codes set used_at = $1::bigint where id = $2::uuid and used_at is null`, [at, hit.id]);
    await q(`update credentials set verified_at = $1::bigint where member_id = $2::uuid and verified_at is null`, [at, who.id]);
    return did("Verified — the address is yours, and the account can act.", `credentials.verified_at[${who.handle}]`, { verified: true }, "/");
  });
}
