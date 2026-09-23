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
