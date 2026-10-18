import { randomBytes, randomUUID } from "node:crypto";
import type { Kysely } from "kysely";
import { sql } from "kysely";
import type { DB } from "./db/types";

/** time-ordered uuid (v7) so ids sort by creation */
export function uuidv7(ms = Date.now()): string {
  const r = randomBytes(10);
  const t = BigInt(ms);
  const hex = t.toString(16).padStart(12, "0");
  const rand = r.toString("hex");
  // version 7 in the 13th nibble, variant 10xx in the 17th
  const v = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-7${rand.slice(0, 3)}-${((parseInt(rand.slice(3, 4), 16) & 0x3) | 0x8).toString(16)}${rand.slice(4, 7)}-${rand.slice(7, 19)}`;
  return v;
}

export function token(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export { randomUUID };

const B32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** next value of a named sequence, locked inside the caller's transaction (never max()+1) */
export async function nextSequence(tx: Kysely<DB>, name: string): Promise<bigint> {
  const row = await sql<{ value: string }>`
    insert into sequences (name, value) values (${name}, 1)
    on conflict (name) do update set value = sequences.value + 1
    returning value`.execute(tx);
  return BigInt(row.rows[0]?.value ?? "1");
}

/** public code like J-PR7F3KQ: prefix, field, then 5 base32 chars from a sequence */
/** A reference a person can quote for a row that has no public code: the id's tail, like a ticket's. */
export const shortRef = (prefix: string, id: string) => `${prefix}-${id.replace(/-/g, "").slice(-6).toUpperCase()}`;

/** The shape publicCode makes: prefix, the field's two letters, five base32 characters (J-PR7F3KQ, seven after the dash). One rule for
 *  every reader of a code, so nothing calls a real code too long (25 T-17). */
export const isJobCode = (code: string) => new RegExp(`^J-[A-Z]{2}[${B32}]{5}$`).test(code.trim().toUpperCase());
export const JOB_CODE_EXAMPLE = "J-PR7F3KQ";

export function publicCode(prefix: string, field: string, n: bigint): string {
  let x = n;
  let out = "";
  for (let i = 0; i < 5; i++) {
    out = B32[Number(x % 32n)] + out;
    x = x / 32n;
  }
  return `${prefix}-${field}${out}`;
}
