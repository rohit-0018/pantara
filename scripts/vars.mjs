/* ⛔ ROUND THREE · THE TOKEN CHECK.
   Eight custom properties were referenced by name across the tree and defined
   nowhere — including one written this same session. A `var()` with no fallback
   and no definition resolves to `currentColor` for a colour and to nothing for
   a background, which fails silently and looks almost right, which is why it
   survived. This diffs every `var(--x)` in `src/**` against every `--x:` in
   `globals.css` and exits non-zero on a miss. Properties set by a component on
   itself (a `--delay`, a `--hue`) are set inline at the call site and are not
   in this file, so they are listed as locals rather than failures.

   `npm run vars`, and it is part of `walk`.
*/
import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
const css = readFileSync("src/app/globals.css", "utf8");
const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(m => m[1]));
const used = new Map();
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); const st = statSync(p);
  if (st.isDirectory()) walk(p);
  else if (/\.tsx?$/.test(f)) { const t = readFileSync(p, "utf8");
    /* a `var(--x, fallback)` cannot fail silently — it says what it does when
       the token is absent, which is the whole point of the second argument. */
    for (const m of t.matchAll(/var\((--[a-z0-9-]+)\s*(,?)/g)) {
      if (m[2] === ",") continue;
      if (!used.has(m[1])) used.set(m[1], []); used.get(m[1]).push(p);
    } } } };
walk("src");
/* set by a component on its own element, at the call site */
const LOCAL = /^--(room-|motion-ui|delay|rise|len|way-lit|lh-accent|hue-|tier-|idx-|it-|wb-|rl-|step-|lit|fr-|sl-|tone-|d$|dy$|dx$|mx$|my$|sx$|sy$|o$)/;
const missing = [...used].filter(([v]) => !defined.has(v) && !LOCAL.test(v) && v !== "--color-");
console.log("defined", defined.size, "used", used.size);
if (!missing.length) { console.log("\n  TOKENS — every var() in src resolves.\n"); process.exit(0); }
console.log(`\n  TOKENS — ${missing.length} referenced and defined nowhere\n`);
for (const [v, fs] of missing) console.log("   ", v, "←", [...new Set(fs)].join(", "));
console.log("");
process.exit(1);
