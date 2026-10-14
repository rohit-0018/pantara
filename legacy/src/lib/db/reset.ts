/* ─── ROUND 27 · K1 · A MEMBER WHO FORGETS THEIR PASSWORD GETS BACK IN ──────

   > # ⛔ **DRIVEN BEFORE THE ROW: `0 matches` for reset or forgot anywhere in the door, the acts, the credentials or the API.**
   > **A credential implies losing it**, and losing it today is the permanent
   > loss of an account with money inside it.

   ⚑ **THE MACHINERY WAS ALREADY HERE AND AIMED AT ONE PURPOSE.** *`joinPantara`
   mints a code, hashes it, stores it with a lifetime, in one transaction;
   `verifyEmail` finds it in constant time and spends it; `sendNewCode` replaces
   it.* **This re-aims that, and the re-aiming is the only new idea in the
   file** — `email_codes.purpose`, added by `0016_reset.sql`.

   > ⛔ **WITHOUT THE PURPOSE COLUMN THIS WOULD HAVE BEEN A HOLE, NOT A FEATURE.**
   > *`verifyEmail` reads EVERY live code for the member. Mint a reset code into
   > the same table and it proves an address nobody proved; mint a verify code
   > and it sets a password.* **Two kinds of secret in one column with no
   > discriminator is the shape of an authentication bypass.**

   ── ⛔ WHY THIS IS NOT AN ACT ───────────────────────────────────────────────

   **`npm run acts` refused `credentials.ts` in round 25 with "writes nothing —
   an act that changes nothing is a read", and the rule under that is the one
   that binds here: an act reads the viewer, and there is no viewer.** *A person
   who has forgotten their password is, to this product, a stranger.* **So these
   are two functions beside `whoOwns`, and the routes compose them.**

   ── ⛔ THE RULE THAT SHAPES EVERY RETURN IN THIS FILE ───────────────────────

   > **NOTHING HERE EVER SAYS WHETHER AN ADDRESS EXISTS.** *`whoOwns` settled
   > this at the sign-in door — "one refusal for both halves, which is not
   > laziness" — and a reset door is where it matters more: a form that answers
   > differently for a known address is a membership list with a search box.*
   **`askForReset` returns the same sentence either way and does the same work
   either way.**                                                             */
import { sql, tx } from "./pg";
import { uuidv7 } from "./uuid";
import { hashSecret, secretMatches, mintCode, CODE_TTL_MS } from "./secret";
import { deliverCode } from "./mail";
import { now as wallNow } from "../clock";

/** ⛔ THE ONE SENTENCE, WHATEVER HAPPENED. It is returned for an address with an
 *  account, for an address without one, and for an address that is not an
 *  address — and it tells the member what to do next in all three cases. */
export const SAID =
  "If there is an account at that address, a six-digit code is on its way to it. It is good for ten minutes and it can be used once.";

export interface Asked { says: string; /** driven-only: whether a code was actually minted */ minted: boolean }

/** ask for a reset by address. */
export async function askForReset(email: string): Promise<Asked> {
  const at = String(email ?? "").trim().toLowerCase();
  if (!at || !at.includes("@")) return { says: SAID, minted: false };

  const rows = await sql<{ member_id: string }>(
    `select member_id::text as member_id from credentials where email = $1::text`, [at]).catch(() => []);
  const row = rows[0];
  if (!row) return { says: SAID, minted: false };

  /* ⛔ ROUND 30 · M1 · THE SCREEN SAYS TEN MINUTES AND IT NOW MEANS IT. *This
     minted `expires_at = NOW + 10 minutes` and `spend()` below accepted any code
     whose `expires_at > NOW` — the same frozen fixture pin on both sides, so the
     test was a constant and a code that reached an inbox once worked for ever.*
     `lib/clock.ts` carries the whole finding. */
  const now = wallNow();
  const code = mintCode();
  await tx(async (q) => {
    /* ⛔ THE OLD RESET CODES ARE SPENT IN THE SAME TRANSACTION, and ONLY the
       reset ones. *`sendNewCode` spends the verify codes the same way; a member
       part-way through proving their address must not lose that because they
       also forgot their password.* */
    await q(`update email_codes set used_at = $1::bigint
              where member_id = $2::uuid and purpose = 'reset' and used_at is null`, [now, row.member_id]);
    await q(`insert into email_codes (id, member_id, code_hash, expires_at, created_at, purpose)
             values ($1::uuid, $2::uuid, $3::text, $4::bigint, $5::bigint, 'reset')`,
      [uuidv7(now), row.member_id, hashSecret(code), now + CODE_TTL_MS, now]);
  });

  /* ⛔ THE DELIVERY'S OUTCOME IS NOT REPORTED TO THE CALLER, and that is the
     rule above applied to the last line: "we could not send to that address" is
     "that address exists". *`lib/db/mail.ts` already logs and records it, which
     is where an operator looks.* */
  await deliverCode(at, code).catch(() => null);
  return { says: SAID, minted: true };
}

export type Reset =
  | { ok: true; handle: string; killed: number }
  | { ok: false; says: string };

/** ⛔ THE CODE, THE NEW PASSWORD, AND EVERY SESSION FOR THAT MEMBER, IN ONE
 *  TRANSACTION.
 *
 *  > # ⛔ **A RESET THAT LEAVES THE OLD SESSIONS ALIVE IS NOT A RESET.**
 *  > *`J5` proved the same thing from the other end — "a cookie-only sign-out
 *  > leaves a live credential on whatever copied it", and `npm run out` found a
 *  > copied token still serving a private page in one press.* **The reason a
 *  > person resets a password is usually that somebody else has it.**
 *
 *  ⚑ **AND IT IS THE SAME TRANSACTION AS THE PASSWORD WRITE**, so there is no
 *  window in which the new password is live and the old sessions are too. */
export async function resetWith(email: string, code: string, password: string): Promise<Reset> {
  const at = String(email ?? "").trim().toLowerCase();
  const typed = String(code ?? "").trim();
  const pw = String(password ?? "");

  /* ⛔ THE SAME REFUSAL FOR ALL THREE WAYS A CODE CAN BE NO GOOD, and for an
     address with no account — the rule at the top of this file. */
  const NO = "That code is wrong, or it has already been used, or it has expired. Ask for another and it will be sent to the address on the account.";

  if (!/^\d{6}$/.test(typed)) return { ok: false, says: NO };
  /* ⛔ THE ONE THING IT DOES SAY OUT LOUD, because it is about what the member
     just typed and not about the account. */
  if (pw.length < 10) return { ok: false, says: "A password of at least ten characters. Nothing else is required of it, and length is the only rule that reliably helps." };

  return tx(async (q) => {
    /* ⛔ ROUND 30 · M1 · and the spend side reads the same real clock, which is
       what makes the ten minutes above enforceable. */
    const now = wallNow();
    const rows = await q<{ member_id: string; handle: string; id: string; code_hash: string }>(
      `select c.member_id::text as member_id, m.label as handle, e.id::text as id, e.code_hash
         from credentials c
         join members m on m.id = c.member_id
         join email_codes e on e.member_id = c.member_id
        where c.email = $1::text and e.purpose = 'reset'
          and e.used_at is null and e.expires_at > $2::bigint
        order by e.created_at desc`, [at, now]);

    const hit = rows.find((r) => secretMatches(typed, r.code_hash));
    if (!hit) return { ok: false, says: NO } as Reset;

    await q(`update email_codes set used_at = $1::bigint where id = $2::uuid and used_at is null`, [now, hit.id]);
    await q(`update credentials set password_hash = $1::text where member_id = $2::uuid`, [hashSecret(pw), hit.member_id]);
    /* ⛔ EVERY SESSION. Not the current one — there is no current one — ALL of
       them, including whoever else had the old password. */
    const gone = await q<{ token: string }>(
      `delete from sessions where member_id = $1::uuid returning token`, [hit.member_id]);

    /* ⛔ AND PROVING THE ADDRESS IS A SIDE EFFECT OF THIS, DELIBERATELY. *Reading
       a code sent to an address IS proof of that address — it is the same proof
       `verifyEmail` accepts, arriving through a different door.* ⚑ It only ever
       sets a null; an account already verified is untouched. */
    await q(`update credentials set verified_at = $1::bigint
              where member_id = $2::uuid and verified_at is null`, [now, hit.member_id]);

    return { ok: true, handle: hit.handle, killed: gone.length } as Reset;
  });
}
