// Six-digit codes: issue, check with attempt limits, spend. Shared by verify, reset, change-email, 2FA.
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { hashCode, sixDigitCode } from "./secret";
import { queueMail } from "./ports/mailer";
import { Refused } from "./errors";

export type Purpose = "verify" | "reset" | "change_email" | "signin_2fa";
const TTL_MIN: Record<Purpose, number> = { verify: 10, reset: 10, change_email: 10, signin_2fa: 5 };
const MAX_ATTEMPTS = 5;

/** Issues a new code (invalidating older unused ones of the same purpose) and queues the mail. With `withhold` the code is made and
 *  mailed to nobody: the address belongs to someone else, and the person must not learn that from a missing step (design/22 A2). */
export async function issueCode(t: Tx, personId: string, purpose: Purpose, toEmail: string, template: string, opts: { withhold?: boolean } = {}): Promise<string> {
  await t.updateTable("email_codes").set({ used_at: new Date() })
    .where("person_id", "=", personId).where("purpose", "=", purpose).where("used_at", "is", null).execute();
  const id = uuidv7();
  const code = sixDigitCode();
  await t.insertInto("email_codes").values({
    id, person_id: personId, purpose, code_hash: hashCode(code, id), target_email: toEmail,
    expires_at: new Date(Date.now() + TTL_MIN[purpose] * 60_000),
  }).execute();
  if (!opts.withhold) await queueMail(t, { to: toEmail, template, data: { code, purpose, personId } });
  return id;
}

/** Checks a code; counts the attempt; spends it on success. Throws Refused with the reason. */
export async function spendCode(t: Tx, personId: string, purpose: Purpose, code: string): Promise<{ targetEmail: string | null }> {
  const row = await t.selectFrom("email_codes").selectAll()
    .where("person_id", "=", personId).where("purpose", "=", purpose).where("used_at", "is", null)
    .orderBy("created_at", "desc").limit(1).executeTakeFirst();
  if (!row) throw new Refused("There is no code waiting. Ask for a new one.", "no-code");
  if (new Date(row.expires_at) < new Date()) throw new Refused("That code has expired. Ask for a new one.", "expired");
  if (row.attempts >= MAX_ATTEMPTS) throw new Refused("Too many wrong tries for that code. Ask for a new one.", "too-many");
  if (hashCode(code, row.id) !== row.code_hash) {
    // counted after the act's transaction rolls back: the refusal must not undo the miss, and a db() write while the transaction
    // still holds its connection waits on itself when the pool has one (24 L-1, 26 Q-15). The message uses the attempts read here.
    const attempts = row.attempts + 1;
    throw new Refused(attempts >= MAX_ATTEMPTS ? "That was the last try for this code. Ask for a new one." : `That code is not right. ${MAX_ATTEMPTS - attempts} tries left.`, "wrong-code",
      { afterRollback: () => countMiss(row.id) });
  }
  // spent only if still unspent: two concurrent submits of the right code cannot both succeed (26 Q-1)
  const spent = await t.updateTable("email_codes").set({ used_at: new Date() }).where("id", "=", row.id).where("used_at", "is", null).executeTakeFirst();
  if (!Number(spent.numUpdatedRows)) throw new Refused("That code was already used. Ask for a new one.", "no-code");
  return { targetEmail: row.target_email };
}

/** Atomic attempt bump, run after the act's transaction has rolled back (26 Q-15). */
async function countMiss(id: string) {
  await db().updateTable("email_codes").set({ attempts: sql`attempts + 1` }).where("id", "=", id).execute();
}
