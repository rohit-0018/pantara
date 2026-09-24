/* ─── ROUND 30 · M1 · WHAT TIME IT IS, AS OPPOSED TO WHEN THE RECORD IS SET ──

   > # ⛔ **`taxonomy.ts`'s `NOW` IS A FIXTURE PIN AND IT WAS BEING USED AS WALL-CLOCK TIME IN THREE SECURITY PATHS.**
   > *Each of them wrote `NOW + n` and then tested it against the same frozen
   > `NOW`, so every comparison was a constant:*
   > - **a session never expired** — `expires_at = NOW + 30 days` is never `< NOW`.
   >   *A copied cookie was a permanent key to that account.*
   > - **a reset code never expired** — minted at `NOW + 10 minutes`, accepted
   >   while `expires_at > NOW`. **The screen says ten minutes.**
   > - **every rate limit was a LIFETIME cap** — every attempt stamped `NOW` and
   >   counted against `NOW - windowMs`. *Three joins per address ever; and an
   >   office, a VPN or a mobile network is one source.*

   ⛔ **THE TRAP THE ROW NAMES: `NOW` DOES TWO JOBS AND ONLY ONE IS WRONG.** *It
   also dates the generated record, which must stay reproducible — changing it
   everywhere would move the fixture under every gate in the build.* **So the
   two are separated rather than reconciled: `NOW` stays the RECORD's clock, and
   this is the WORLD's.**

   ⚑ **AND THE SEPARATION IS NOT NEW — ROUND 21's `D8` MADE IT FOR `ago()` AND
   NOTHING CARRIED IT INTO THE SPINE.** *`fmt.ts` has had `present()` since then,
   and `scripts/clock.mjs` has asserted both readings of every case since then.*
   **`fmt.ts`'s `present()` now delegates here, so there is one home rather than
   two spellings of `Date.now()`.**

   ⛔ **THIS FILE IMPORTS NOTHING, AND THAT IS ITS WHOLE JOB** — the same reason
   `lib/joined.ts` and `lib/public.ts` import nothing. *It is read from the edge,
   from the spine and from display code alike, and a clock that drags a module
   graph behind it is a clock somebody will avoid importing.*                 */

/** ⛔ THE ONLY PLACE THIS PRODUCT ASKS THE WORLD WHAT TIME IT IS.
 *  *Anything whose lifetime is measured in REAL time reads this: a session, a
 *  one-time code, a rate-limit window.* **Anything measuring the AGE OF A
 *  RECORD ROW reads `taxonomy.ts`'s `NOW`, and `CLAUDE.md`'s round-20 rule —
 *  "nothing measuring days-ago may call `Date.now()`" — is about that half and
 *  is untouched by this.** */
export const now = (): number => Date.now();

/** ⚑ A WINDOW'S START, SO A CALLER NEVER SPELLS THE SUBTRACTION ITSELF.
 *  *`limit.ts` counted `at > NOW - windowMs` with a frozen `NOW`; the shape was
 *  right and the clock was wrong.* */
export const since = (ms: number): number => now() - ms;
