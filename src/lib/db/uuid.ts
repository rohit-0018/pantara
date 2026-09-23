/* ─── ROUND 22 · E1 · ONE MINTER, BECAUSE TWO COPIES DRIFT ──────────────────

   ⛔ **`arch/BACKEND.md` RULES UUIDv7 AND IT IS THE ROUND-21 ONE-WAY DOOR.**
   *Postgres grows `uuidv7()` natively at 18 and `gen_random_uuid()` is v4,
   which is not time-ordered — so minting it in JavaScript is the only answer
   that is identical on PGlite today and Neon later.*

   ⚑ **IT WAS WRITTEN TWICE.** `D5` put it in `/api/post` and `E1` needed it for
   a member. **An id scheme chosen in round twenty-one is the id scheme of round
   two hundred, and two functions that mint it is two chances to write a
   different layout.** *`db-mentions` and `db-check` both assert the layout, and
   they would have asserted it about one of the two.*                       */
import { randomUUID } from "node:crypto";

/** a time-ordered id whose order is the record's — the caller names the clock. */
export function uuidv7(ms: number): string {
  const t = BigInt(ms).toString(16).padStart(12, "0");
  const r = randomUUID().replace(/-/g, "");
  const hex = t + "7" + r.slice(13, 16) + ((parseInt(r[16], 16) & 0x3 | 0x8).toString(16)) + r.slice(17);
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}
