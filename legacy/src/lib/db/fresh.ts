/* ─── ROUND 31 · P3 · EMPTY IS NOT FAILED, AND THE PRODUCT COULD NOT TELL ───

   > # ⛔ **THIS IS THE FAULT THAT MAKES A DEPLOY DANGEROUS RATHER THAN MERELY BROKEN.**
   > *A broken deploy tells you it is broken. This one does not.*

   ⛔ **EVERY PIECE OF IT IS ALREADY IN THE TREE AND EACH PIECE IS CORRECT ON ITS
   OWN.** *`lib/db/members.ts` merges only the columns a row actually has — with
   no rows the loop body never runs, so it merges nothing and **never throws**,
   which its own comment says in as many words. `lib/db/overlay.ts` records a
   fallback only in a `.catch`, and on success calls `noteRead(name, true)`,
   which CLEARS the ledger. So `FellBack` stays silent, and every surface that
   reaches `lib/seed` renders the invented members — complete with their
   settlements and their standing — to a real stranger, identically to a healthy
   product.*

   ⛔ **`D3` AND `E1` RULED THAT THE FIXTURE STANDS WHEN THE DATABASE CANNOT BE
   REACHED, AND THAT RULING IS KEPT.** *It is about a store that FAILED.* **This
   is about a store that is EMPTY. Two different facts, and the product had one
   word for both.**

   ⚑ **THE FIXTURE IS NOT THE ENEMY.** *`BRIEF-31` `P3`: this row removes a lie,
   not a fixture — the invented record stays fully usable as the local
   development fixture, and a member can ask to see it.*

   ── THE COMPOSITION · `notes/fresh-sources.md` ② ───────────────────────────
   > refero `pages/830fe238`, Linktree, image opened: an empty earnings
   > dashboard offering **"Pick a product to share"** in the brand fill beside
   > **"Show sample data"**, quiet and outlined. **Sample data is a thing you ask
   > for, never a thing you are handed and left to assume is yours.**          */
import { sql } from "./pg";

/** ⛔ ONE ROUND TRIP, CACHED FOR THE REQUEST. *Every surface asks, and a
 *  `count(*)` per surface is a count per surface.* */
let asked: Promise<boolean> | null = null;
let askedAt = 0;
const TTL = 5_000;

/** ⛔ WHAT "FRESH" MEANS, AND IT IS NOT "NO ROWS AT ALL". *A member who has just
 *  signed up IS a row — their own — and a store holding only them is still a
 *  store with nothing in it to show.* **The question is whether this product has
 *  any finished work in it, because that is what every figure on every surface
 *  is computed from.**
 *  ⚑ *`jobs` rather than `members`: a hundred members who have done nothing
 *  make a product with nothing to show, and `moved_at is not null` is the same
 *  predicate `lib/db/jobs.ts` uses for a job the record has heard of.* */
export async function isFresh(): Promise<boolean> {
  const now = Date.now();
  if (!asked || now - askedAt > TTL) {
    askedAt = now;
    asked = sql<{ n: number }>(
      `select count(*)::int as n from jobs where moved_at is not null`)
      .then((r) => Number(r[0]?.n ?? 0) === 0)
      /* ⛔ AND A STORE THAT CANNOT BE REACHED IS NOT A FRESH ONE. *That is `D3`'s
         case and the fixture standing is the right answer to it — saying "there
         is nothing here yet" about a database that is merely unreachable would
         be a second lie replacing the first.* */
      .catch(() => false);
  }
  return asked;
}

/** ⛔ FOR A WRITE PATH THAT HAS JUST CHANGED THE ANSWER. *The first job ever
 *  taken makes the product not-fresh, and a surface still holding a five-second
 *  answer would tell that member their own work does not exist.* */
export function refreshFresh(): void { asked = null; askedAt = 0; }
