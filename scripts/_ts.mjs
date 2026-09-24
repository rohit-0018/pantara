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
import { pathToFileURL } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve as abs } from "node:path";
import { fileURLToPath } from "node:url";

/* ⛔ ROUND 30 · M3 · AND `@/` TOO, BECAUSE `src/server/acts` IS WRITTEN IN IT.
   *Every file under `src/lib` imports its neighbours relatively, which is all
   this hook ever needed. The ACT seam does not: `joinPantara.ts` reaches for
   `@/lib/db/pg`, and a gate importing an act got
   `ERR_MODULE_NOT_FOUND: Cannot find package '@/lib'`.*
   ⚑ **THE ALIAS IS READ OUT OF `tsconfig.json`, NEVER TYPED HERE.** *The first
   version typed `src` into this file under a comment saying it read it from
   there — the law-file fault this repo keeps finding, committed inside the
   sentence claiming otherwise.* **A path spelt twice is a path that will
   disagree with itself, and a comment claiming a derivation stops anyone
   checking.** */
const ROOT = abs(dirname(fileURLToPath(import.meta.url)), "..");
const EXT = [".ts", ".tsx", "/index.ts", "/index.tsx", ".js", ".mjs", ".json", ""];

/* `tsconfig.json` carries comments, so it is not JSON.parse-able as it stands —
   the two shapes the paths block takes are read directly instead. */
const TSCONFIG = readFileSync(abs(ROOT, "tsconfig.json"), "utf8");
const ALIASES = [...TSCONFIG.matchAll(/"([^"]+)\/\*"\s*:\s*\[\s*"\.\/([^"]+)\/\*"/g)]
  .map(([, from, to]) => [from + "/", to + "/"]);
if (!ALIASES.length) throw new Error("scripts/_ts.mjs: tsconfig.json declares no path alias — the shape it reads has moved");

registerHooks({
  resolve(spec, ctx, next) {
    const alias = ALIASES.find(([from]) => spec.startsWith(from));
    if (alias) {
      const base = abs(ROOT, alias[1] + spec.slice(alias[0].length));
      for (const e of EXT) if (existsSync(base + e)) return next(pathToFileURL(base + e).href, ctx);
    }
    if ((spec.startsWith("./") || spec.startsWith("../")) && !/\.(ts|tsx|js|mjs|cjs|json)$/.test(spec)) {
      try { return next(spec + ".ts", ctx); } catch { /* fall through to the real specifier */ }
    }
    return next(spec, ctx);
  },
});
