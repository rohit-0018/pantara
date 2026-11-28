// Password and code hashing, token hashing, symmetric encryption (design/07 §Identity).
import { WEAK_PASSWORDS } from "./weak-passwords";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { env } from "./env";

const N = 2 ** 15, R = 8, P = 1, KEYLEN = 64;
function scrypt(password: string, salt: Buffer, keylen: number, opts: { N: number; r: number; p: number; maxmem: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => scryptCb(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

/** Fixed-cost comparison; a stored hash of `DUMMY` is used for unknown accounts so timing is equal. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, saltB64, keyB64] = stored.split("$");
  if (alg !== "scrypt" || !n || !r || !p || !saltB64 || !keyB64) return false;
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), KEYLEN, { N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024 });
  const expected = Buffer.from(keyB64, "base64");
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** The password_hash of an account that joined through a provider and has set no password: it matches no password (verifyPassword wants
 *  "scrypt$"), so only a linked provider or a reset opens it. */
export const NO_PASSWORD = "none$provider";
export const hasPassword = (stored: string) => stored.startsWith("scrypt$");

let dummy: string | null = null;
export async function dummyHash(): Promise<string> {
  if (!dummy) dummy = await hashPassword("not-a-real-password-" + randomBytes(8).toString("hex"));
  return dummy;
}

/** six digits, uniformly random */
export function sixDigitCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

/** hash a code for storage; codes are short so they get a per-row salt */
export function hashCode(code: string, salt: string): string {
  return sha256(`${salt}:${code}`);
}

/** daily-rotating hash of an IP so sessions can be grouped without storing the address */
export function ipHash(ip: string | null | undefined, day = new Date().toISOString().slice(0, 10)): string {
  if (!ip) return "";
  return sha256(`${env().APP_KEY}:${day}:${ip}`).slice(0, 32);
}

function appKey(): Buffer {
  const raw = Buffer.from(env().APP_KEY, "base64");
  return raw.length >= 32 ? raw.subarray(0, 32) : createHash("sha256").update(env().APP_KEY).digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", appKey(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}

export function decrypt(blob: string): string {
  const [ivB64, tagB64, encB64] = blob.split(".");
  if (!ivB64 || !tagB64 || !encB64) throw new Error("bad ciphertext");
  const d = createDecipheriv("aes-256-gcm", appKey(), Buffer.from(ivB64, "base64"));
  d.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([d.update(Buffer.from(encB64, "base64")), d.final()]).toString("utf8");
}

/** A stored file sealed at rest (0048: identity documents): "PSF1" · 12-byte IV · 16-byte tag · AES-256-GCM ciphertext, under a key of its
 *  own derived from APP_KEY, so a copy of the disk alone reads nothing, and a sealed file and a sealed string never share a key. */
const SEAL_MAGIC = Buffer.from("PSF1");
const fileKey = () => createHmac("sha256", appKey()).update("pantara:files:v1").digest();
/** A short signature over `what` for `purpose` (the Studio's picture links, design/34 cycle 7): only what Pantara signed is served. */
export function signFor(purpose: string, what: string): string {
  return createHmac("sha256", appKey()).update(`pantara:${purpose}:v1:${what}`).digest("base64url").slice(0, 32);
}
export function signedBy(purpose: string, what: string, sig: string): boolean {
  const want = Buffer.from(signFor(purpose, what)); const got = Buffer.from(String(sig));
  return want.length === got.length && timingSafeEqual(want, got);
}

export function sealBytes(plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", fileKey(), iv);
  const enc = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([SEAL_MAGIC, iv, c.getAuthTag(), enc]);
}
export function openBytes(sealed: Buffer): Buffer {
  if (sealed.length < 32 || !sealed.subarray(0, 4).equals(SEAL_MAGIC)) throw new Error("not a sealed file");
  const d = createDecipheriv("aes-256-gcm", fileKey(), sealed.subarray(4, 16));
  d.setAuthTag(sealed.subarray(16, 32));
  return Buffer.concat([d.update(sealed.subarray(32)), d.final()]);
}

/** The top ten thousand common passwords (core/weak-passwords.ts), plus Pantara's own words and a single repeated character. */
const OWN = new Set(["password1234", "123456789012", "qwertyuiop12", "letmein12345", "pantarapantara", "pantara12345"]);
export function isWeakPassword(p: string): boolean {
  const low = p.toLowerCase();
  const core = low.replace(/^[^a-z]+|[^a-z]+$/g, ""); // "password1234" is "password" with a number on the end
  return OWN.has(low) || WEAK_PASSWORDS.has(low) || (core.length >= 4 && WEAK_PASSWORDS.has(core)) || /^(.)\1{11,}$/.test(p);
}

/** encrypt()'s shape: a 12-byte iv, a 16-byte tag and the body, each base64, joined by dots. */
const CIPHER = /^[A-Za-z0-9+/]{16}\.[A-Za-z0-9+/]{22}==\.[A-Za-z0-9+/]*={0,2}$/;
export const looksEncrypted = (v: string) => CIPHER.test(v);

/** A value that may be ciphertext from encrypt() or, from before encryption was switched on, plain. Plain is returned only when the value
 *  is not in the cipher's shape; ciphertext that will not open (APP_KEY changed) is null, never passed on as if it were the plain value:
 *  callers say so and raise it (26 Q-18). */
export function openSecret(v: string | null | undefined): string | null {
  if (!v) return null;
  if (!looksEncrypted(v)) return v;
  try { return decrypt(v); } catch { return null; }
}
