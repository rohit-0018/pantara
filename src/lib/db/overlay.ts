/* ─── ROUND 23 · G6 · THE OVERLAY'S CACHE, AND WHERE EACH HALF OF IT LIVES ───

   > # ⛔ **THE DATABASE SAID THE JOB WAS HELD. EVERY SURFACE SAID IT WAS OPEN. NOTHING ANYWHERE PRINTED A WORD.**
   > *`takeJob` wrote the row, `refreshJobs()` bumped the version, the page
   > awaited `hydrateJobs()` — and the overlay returned in a microsecond
   > without running, because its `done` promise said the work was already
   > finished.* **It was finished. It had been applied to a copy of `seed.ts`
   > that no longer existed.**

   ⛔ **AN OVERLAY IS NOT A CACHE OF A VALUE — IT IS A MUTATION OF MODULE
   STATE.** `hydrate()` writes into `BRICK_BY_CODE` and `MEMBER_BY_HANDLE`,
   which are module-level objects. *`lib/joined.ts` taught this repo that a
   route handler and a page are two bundles and two copies of a module, and
   the answer there was to move the cache onto `globalThis`.* **For a VALUE
   that is the whole answer. For a MUTATION it is exactly half of it, and the
   wrong half: a flag on `globalThis` outlives the module it is describing, so
   the second copy — a new bundle, or the same file re-evaluated — is told the
   work is done and never does it.**

   ⚑ **SO THE TWO HALVES LIVE IN TWO PLACES, AND EACH IS WHERE IT BELONGS:**

     · the VERSION is shared, on `globalThis` — an act in any bundle bumps it
       and every copy of every overlay is stale from that instant.
     · the APPLIED promise is MODULE-LOCAL — it records that *this* copy of the
       record has been overlaid, which is the only thing it was ever able to
       know.

   ⛑ *Found by driving, not by reading: a job taken through the Studio, the row
   written, the page reloaded, and the chart identical. Three restarts of the
   dev server said the same thing before the cache was the suspect.* */

import { noteRead } from "./reached";

type Bus = { version: number };

export function overlay(name: string, load: () => Promise<void>) {
  const key = `__pantara_overlay_${name}`;
  const G = globalThis as unknown as Record<string, Bus | undefined>;
  const bus: Bus = (G[key] ??= { version: 0 })!;

  /* ⛔ MODULE-LOCAL ON PURPOSE. See above — this is the fix, not an oversight. */
  let done: Promise<void> | null = null;
  let doneFor = -1;

  return {
    /** every act that moves one of these calls this, and the next read sees it. */
    refresh(): void { bus.version += 1; },
    async hydrate(): Promise<void> {
      if (done && doneFor === bus.version) return done;
      doneFor = bus.version;
      /* ⛔ AND IT SAYS SO WHEN IT FAILS. A bare `catch {}` here hid a broken
         overlay behind a page that rendered perfectly. */
      done = load()
        .then(() => noteRead(name, true))
        .catch((e) => {
          /* ⛔ ROUND 25 · J1 · IT SAYS SO ON SCREEN NOW, NOT ONLY IN A TERMINAL
             NOBODY IS WATCHING. `lib/db/reached.ts` carries the ledger and
             `components/FellBack.tsx` renders it on every surface. */
          noteRead(name, false, e);
          console.error(`[pantara] the ${name} overlay failed — the generated record stands:`, e);
        });
      return done;
    },
  };
}
