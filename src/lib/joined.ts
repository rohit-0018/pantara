/* ─── ROUND 22 · E2 · WHO WALKED IN, AS OPPOSED TO WHO WAS GENERATED ────────

   ⛔ **THIS FILE IMPORTS NOTHING, AND THAT IS ITS WHOLE JOB.** *The set is
   filled by `lib/db/members.ts`, which imports the spine — `node:fs` and a
   WASM Postgres — and `scripts/db-check.mjs` fails the build if any
   `"use client"` file reaches that.* **`lib/match.ts` needs the distinction and
   is imported from both sides, so the distinction lives here.**
   ⚑ *`lib/public.ts` is the same pattern, and it exists because the middleware
   importing `db/session.ts` 500'd on `node:fs` for ninety seconds.*

   **The distinction itself: a member the seed invented has a life — a wall, a
   standing band, a ledger. A member who answered eight questions has an
   answer sheet.** *Saying "you declared this at onboarding" to somebody who
   never saw a door is the fault `E2` names, and this is what tells them
   apart.*                                                                  */
/* ⛔ ON `globalThis`, NOT IN MODULE SCOPE, AND IT WAS DRIVEN. **Next bundles a
   route handler and a page separately, so `/api/join` and `/record/[handle]`
   hold DIFFERENT COPIES of a module's state** — the join marked its own copy
   and the page read its own, and the arrival came back a 404 for the member it
   had just made. *`db/pg.ts` documents the same lesson one floor down: "the
   handle lives on `globalThis`, not in module scope, and this was driven."*
   ⚑ A `Set` on the process is the smallest thing that both bundles can agree
   about, and this file still imports nothing. */
const G = globalThis as typeof globalThis & { __pantara_joined?: Set<string> };
export const JOINED: Set<string> = (G.__pantara_joined ??= new Set<string>());

/* ─── ROUND 40 · N5 · AND THE BOUNDARY ROUND 25 SETTLED, READ FROM THE TABLE ──

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "Say plainly it was seeded"** — *the record shows the account is example data.*

   ⛔ **`JOINED` IS NOT QUITE THE RIGHT QUESTION FOR THAT SENTENCE.** *It answers
   "did this member walk in", which is filled by the loader noticing a row the
   fixture does not have — an INFERENCE about where a row came from.* **`REAL`
   answers the question round 25 actually settled: is there a sign-in credential
   row for them**, and `0015_credentials.sql`'s own ruling is that the absence
   of that row IS the boundary between real and invented. *Nobody can sign in as
   an invented member because there is nothing to sign in with.*

   ⛑ **IT IS FILLED FROM THE SAME QUERY THE LOADER ALREADY RUNS**, so it costs
   no round trip and it is correct on a cold process the moment `hydrate()` has
   been awaited — which is what `BRIEF-40`'s trap asks for. ⚑ *On `globalThis`
   for the reason the set above is: a route handler and a page are two bundles.*/
const R = globalThis as typeof globalThis & { __pantara_real?: Set<string> };
export const REAL: Set<string> = (R.__pantara_real ??= new Set<string>());

/** ⛔ IS THIS RECORD ONE THE PLATFORM WROTE. *The positive form, so no caller
 *  has to remember which way round the set is.* ⛒ **It answers `false` for a
 *  handle nobody has heard of** — an unknown member is not an invented one, and
 *  the route 404s on that before this is ever asked. */
export const wasSeeded = (handle: string): boolean => REAL.size > 0 && !REAL.has(handle);
