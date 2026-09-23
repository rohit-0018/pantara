/* ─── ROUND 25 · J3 · HASHING, AND WHY THERE IS NO NEW DEPENDENCY ───────────

   ⛔ **`scrypt` IS IN NODE.** *`arch/BACKEND.md` §② prices this build at eight
   runtime dependencies with the one that ships being `@neondatabase/serverless`;
   adding `bcrypt` or `argon2` to hash a password would spend that budget on
   something the platform already provides.* **`scryptSync` with a random salt,
   16 bytes of salt and 64 of key, compared in constant time.**

   ⛔ **NEVER RECOVERABLE, AND THAT INCLUDES THE ONE-TIME CODE.** *A code stored
   in the clear is a password reset for anybody who can read the table* — which
   is the whole argument for hashing the password in the first place, applied to
   the thing that can replace it.

   ⚑ **NO SECRET IS COMMITTED AND THE BUILDER READS NO KEY.** *Nothing in this
   file has a key to read: a salt is generated per row and stored beside the
   hash, which is what a salt is for.*                                        */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** `scrypt$<salt hex>$<key hex>` — one string, one column, no second field. */
export function hashSecret(plain: string): string {
  const salt = randomBytes(16);
  const key = scryptSync(plain, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

/** ⛔ CONSTANT TIME. *A comparison that returns early on the first wrong byte
 *  tells an attacker how much of the secret they have.* */
export function secretMatches(plain: string, stored: string): boolean {
  const [scheme, saltHex, keyHex] = String(stored).split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const key = Buffer.from(keyHex, "hex");
  let got: Buffer;
  try { got = scryptSync(plain, Buffer.from(saltHex, "hex"), key.length); }
  catch { return false; }
  return key.length === got.length && timingSafeEqual(key, got);
}

/* ⛔ SIX DIGITS, FROM `randomBytes` AND NOT FROM `Math.random`. *A code a member
   reads off a screen has to be short, and a short secret drawn from a
   predictable generator is not a secret at all.* */
export function mintCode(): string {
  return String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, "0");
}

/** ⛔ TEN MINUTES. *Long enough to find the email, short enough that a code left
 *  in an inbox is not a standing key.* */
export const CODE_TTL_MS = 10 * 60_000;
