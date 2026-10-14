"use server";
/* ─── ROUND 25 · J3 · “Send it again.” ──────────────────────────────────────

   ⛔ **THE ADDRESS IS NOT AN ARGUMENT** — it comes from the credential row of
   whoever is signed in. *An act that took one would answer "is there an account
   here" to anybody who asked, and `verifyEmail` carries the same reasoning.*

   ⚑ **AND ASKING FOR A NEW ONE SPENDS THE OLD ONES.** *Two live codes for one
   address is two chances at a six-digit secret, and a member who asked for a
   fresh code has told you the first one is no use to them.*                 */
import { tx } from "@/lib/db/pg";
import { viewer } from "@/lib/db/session";
import { uuidv7 } from "@/lib/db/uuid";
import { hashSecret, mintCode, CODE_TTL_MS } from "@/lib/db/secret";
import { deliverCode } from "@/lib/db/mail";
import { did, refused, type Did } from "./_shape";
import { within } from "@/lib/db/limit";

export async function sendNewCode(): Promise<Did> {
  const who = await viewer();
  if (!who) return refused("You are not signed in, so there is no address to send to.", "nobody");

  /* ⛔ ROUND 27 · K5 · AND A CAP ON ASKING. *This one is signed in, so the
     ADDRESS is the subject and the source is the same member's machine — a
     member who asks for a code five times in fifteen minutes has a problem the
     sixth code will not solve, and an account somebody else is sitting on is
     the case the cap is for.* */
  const gate = await within("code", who.handle, "signed-in");
  if (!gate.ok) return refused(gate.says, "refused");

  const at = Date.now();
  const code = mintCode();
  const email = await tx(async (q) => {
    const rows = await q<{ email: string }>(
      `select email from credentials where member_id = $1::uuid and verified_at is null`, [who.id]);
    if (!rows.length) return null;
    /* ⛔ THE OLD ONES ARE SPENT IN THE SAME TRANSACTION. */
    await q(`update email_codes set used_at = $1::bigint where member_id = $2::uuid and used_at is null`, [at, who.id]);
    await q(
            /* ⛔ ROUND 27 · K1 · THE PURPOSE IS NAMED RATHER THAN DEFAULTED. *`email_codes`
         now holds two kinds of secret, and a code without a discriminator is an
         authentication bypass — a reset code would verify an address nobody
         proved, and a verify code would set a password.* **The column defaults
         to `verify`; naming it here is what stops the default being
         load-bearing.** */
      `insert into email_codes (id, member_id, code_hash, expires_at, created_at, purpose)
       values ($1::uuid, $2::uuid, $3::text, $4::bigint, $5::bigint, 'verify')`,
      [uuidv7(at), who.id, hashSecret(code), at + CODE_TTL_MS, at]);
    return rows[0].email;
  });

  if (!email) return refused("There is nothing to verify on this account.", "not-here");
  const sent = await deliverCode(email, code);
  return did(sent.says, `email_codes[${who.handle}]`, { sent: sent.ok }, "/verify");
}
