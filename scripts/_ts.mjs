/* ─── ROUND 12 · §①b · READING THE RECORD ITSELF, NOT THE PAGE IT DREW ────────

   ⛔ THIRTY-EIGHT INSTRUMENTS IN THIS REPO AND EVERY ONE OF THEM OPENS A
   BROWSER. `walk` `job` `measure` `contrast` `reach` `spec` `suspend` — they
   all drive `localhost:3300` and read what came out the other end. That is the
   right instrument for a screen and the wrong one for a seed: a re-roll only
   becomes visible on a page if it happens to change a word somebody is looking
   at, which is exactly how `consentToRecord`'s two deleted draws moved a door's
   figure from 11 to 17 with a green build, green types and a green `walk`.

   So this hook lets a plain Node script import `src/lib/*.ts` directly. Node 24
   strips the types on its own; the one thing it will not do is guess an
   extension, and every import in `src/lib` is written the way a bundler reads
   it — `./rng`, not `./rng.ts`. One resolve hook closes that gap, and nothing
   about the product has to change to be measurable.

   ⚑ IT IS A RESOLVE HOOK AND NOT A TRANSFORM. Nothing here rewrites a line of
   the record. If this file ever starts editing source on its way in, the gate
   it serves stops being evidence. */
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if ((spec.startsWith("./") || spec.startsWith("../")) && !/\.(ts|tsx|js|mjs|cjs|json)$/.test(spec)) {
      try { return next(spec + ".ts", ctx); } catch { /* fall through to the real specifier */ }
    }
    return next(spec, ctx);
  },
});
