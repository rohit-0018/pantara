/* ─── ROUND 25 · J4 · WHO OWNS THIS ADDRESS AND THIS PASSWORD ───────────────

   > # ⛔ **THIS WAS WRITTEN AS AN ACT AND `npm run acts` REFUSED IT IN ONE LINE: "writes nothing — an act that changes nothing is a read."**
   > *It was right, and the shape it forced is better: the only WRITE in signing
   > in is the session, and `src/lib/db/session.ts` has owned that since round
   > 22 because an act may not own the thing that makes a viewer.* **So this is
   > a read that answers "whose is this", beside `open()` and `close()`, and the
   > route composes the two.**

   ⛔ **KNOWING A HANDLE GETS YOU NOTHING.** *Until this act, `/enter` listed
   every member in the system with a button beside each name and its sign-in
   read only a handle — Pantara's own house account included. **Anyone with the
   URL could be anyone.***

   ⚑ **NO VIEWER: this is the act that MAKES one.** *There is no session to
   read; that is the point of it, and `npm run acts` checks this file reads none
   rather than taking the comment's word.*

   ⛔ **AND ONE REFUSAL FOR BOTH HALVES, WHICH IS NOT LAZINESS.** *"No address
   here" and "wrong password" are two different facts, and telling them apart
   turns the sign-in form into a list of who has an account.* **One sentence,
   and the work is done either way** — the comparison runs against a dummy hash
   when there is no row, so a missing address and a wrong password take the same
   time. *`lib/db/secret.ts` compares in constant time for the same reason one
   level down.*

   ⚑ **AN UNVERIFIED ACCOUNT MAY SIGN IN.** *`J3`: it may READ and may not ACT —
   a check stops an act, never a read — so the gate on `verified_at` lives on
   the acts and not here. Sending somebody away from the door with a code in
   their inbox and nowhere to type it is the opposite of the rule.*          */
import { sql } from "./pg";
import { secretMatches, hashSecret } from "./secret";

/* ⛔ THE WORK IS DONE EVEN WHEN THERE IS NO ROW. A hash computed once at module
   load, compared against when the address is unknown, so the two paths cost the
   same. */
const NOBODY = hashSecret("there is no account at this address");

export interface Owner { handle: string; verified: boolean }

/** the member this pair belongs to, or a sentence saying it belongs to nobody. */
export async function whoOwns(email: string, password: string): Promise<{ ok: true; who: Owner } | { ok: false; says: string }> {
  const at = String(email ?? "").trim().toLowerCase();
  const pw = String(password ?? "");
  if (!at || !pw) return { ok: false, says: "An address and a password." };

  const rows = await sql<{ handle: string; password_hash: string; verified_at: string | null }>(
    `select m.label as handle, c.password_hash, c.verified_at
       from credentials c join members m on m.id = c.member_id
      where c.email = $1::text`, [at]).catch(() => []);

  const row = rows[0];
  const ok = secretMatches(pw, row?.password_hash ?? NOBODY);
  if (!row || !ok) {
    return { ok: false, says: "That address and that password do not go together. Nothing else about the account is said here, on purpose." };
  }
  return { ok: true, who: { handle: row.handle, verified: row.verified_at !== null } };
}

/** ⛔ AND WHETHER THE ADDRESS ON AN ACCOUNT HAS BEEN PROVEN — the one fact every
 *  act needs before it writes. *`J3`: an unverified account may READ and may not
 *  ACT.* **An invented member has no row here, so `false` is the honest answer
 *  for all 160-odd of them.** */
export async function verified(memberId: string): Promise<boolean> {
  const rows = await sql<{ verified_at: string | null }>(
    `select verified_at from credentials where member_id = $1::uuid`, [memberId]).catch(() => []);
  return !!rows[0] && rows[0].verified_at !== null;
}
