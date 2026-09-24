/* ─── ROUND 31 · P3 · THE FIXTURE DOES NOT ENTER A FRESH PRODUCT ────────────

   > # ⛔ **THE ROW FORBIDS THE OBVIOUS FIX AND IS RIGHT TO.**
   > *`BRIEF-31` `P3`: dozens of files read `MEMBER_BY_HANDLE` and
   > `BRICK_BY_CODE`, and **a row that tries to edit them all is a round, not a
   > row**. The end is about what a member SEES, not about how many modules
   > changed.*

   ⛔ **SO IT IS CUT OFF WHERE IT ENTERS, NOT WHERE IT IS READ.** *`lib/seed.ts`
   builds `MEMBERS`, `MEMBERSHIPS` and `BRICKS` as mutable arrays at module
   load, and `MEMBER_BY_HANDLE` / `BRICK_BY_CODE` are snapshots of them. **One
   place, and every one of the dozens of readers sees an empty population and
   takes the path it already has for one** — which `npm run fresh` measured:
   24 of 43 routes already say "there is nothing yet" in the product's own
   words.*

   ⛔ **AND IT IS NOT THE SAME AS A STORE THAT FAILED.** *`D3` and `E1` ruled
   that the fixture stands when the database cannot be reached, and that ruling
   is untouched — `isFresh()` answers FALSE on an unreachable store, so the
   fixture stands exactly as it did.*

   ⚑ **ONCE PER PROCESS, AND ONLY DOWNWARD.** *A store that is fresh now may
   hold work in a minute; emptying again would be a no-op, and REFILLING is not
   something this file does. The generated record is restored by restarting,
   which is what a local fixture is for.*                                    */
/* ⛔ THE STORE IS HANDED IN, AND THAT IS NOT A STYLE CHOICE — IT IS A DEADLOCK
   THIS ROW ALREADY CAUSED. *The first version called `isFresh()`, which calls
   `sql()`, which awaits `pg()` — **the very promise this runs inside**. The
   server hung for ever: `npm run fresh` waited 120 seconds and reported "the
   server on the empty store never came up", which reads exactly like a build
   fault and is not one.* ⚑ **Round 20's lesson one layer down: a cycle between
   two modules fails at RUNTIME, not at build, and `tsc` passes clean on it.** */
import {
  MEMBERS, MEMBERSHIPS, APPLICATIONS, BRICKS, BLOCKS, APPROVALS, SETTLEMENTS,
  STANDING_LOG, VENTURES, SOCIETIES, MEMBER_BY_HANDLE, BRICK_BY_CODE,
} from "../seed";
import {
  POSTS, THREADS, REQUESTS, CALLS, CALL_NOTES, REPORTS, DISPUTES,
} from "../content";

const G = globalThis as typeof globalThis & { __pantara_unseeded?: boolean };

interface Asks { query<T>(text: string, params?: unknown[]): Promise<{ rows: T[] }> }

export async function unseedIfFresh(db: Asks): Promise<boolean> {
  if (G.__pantara_unseeded) return true;
  /* ⛔ ASKED OF THE HANDLE DIRECTLY. *Same predicate `lib/db/fresh.ts` states
     and the same reason — finished work, not member count — but it cannot go
     back through the accessor from in here.* */
  const r = await db.query<{ n: number }>(
    `select count(*)::int as n from jobs where moved_at is not null`).catch(() => null);
  /* a store that cannot be read is `D3`'s case: the fixture stands */
  if (!r || Number(r.rows[0]?.n ?? 1) !== 0) return false;
  G.__pantara_unseeded = true;

  /* ⛔ THE ARRAYS ARE EMPTIED IN PLACE, because every reader holds the same
     reference — reassigning the binding would leave them all pointing at the
     old population. */
  /* ⛔ EVERY GENERATED POPULATION, NOT THE THREE THAT WERE OBVIOUS. *Driven:
     emptying members, memberships and bricks took the walk from 15 routes to
     SIX — and the six that were left named ventures, societies, posts and
     calls, which are populations of their own.* **The row's end is about what a
     member sees, so the list is what a member can see.**
     ⚑ *Read from `seed.ts` and `content.ts`'s own exports rather than guessed;
     a population added later and not added here is a route that goes red in
     `npm run fresh`, which is the right way round.* */
  for (const pop of [
    MEMBERS, MEMBERSHIPS, APPLICATIONS, BRICKS, BLOCKS, APPROVALS, SETTLEMENTS,
    STANDING_LOG, VENTURES, SOCIETIES,
    POSTS, THREADS, REQUESTS, CALLS, CALL_NOTES, REPORTS, DISPUTES,
  ]) (pop as unknown[]).length = 0;
  for (const k of Object.keys(MEMBER_BY_HANDLE)) delete MEMBER_BY_HANDLE[k];
  for (const k of Object.keys(BRICK_BY_CODE)) delete BRICK_BY_CODE[k];

  console.log("[pantara] the store holds no finished work — the generated record is not being shown");
  return true;
}
