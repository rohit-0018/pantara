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

/* ⛔ ROUND 9V · AND ANIMATION NAMES, FOR THE SAME REASON.
   An `animation: fade …` whose keyframe does not exist fails in TOTAL SILENCE —
   the browser does not animate and says nothing, exactly like a `var(--x)` with
   no definition. V-H1 deleted `@keyframes fade` and left `.area-fill` naming
   it, so a chart's shaded area stopped arriving and nothing anywhere reported
   it. I made that one myself, within the hour, which is the argument for the
   check. */
const RESERVED = new Set(["none", "initial", "inherit", "unset", "revert", "paused", "running",
  "infinite", "alternate", "normal", "reverse", "forwards", "backwards", "both", "linear", "ease",
  "ease-in", "ease-out", "ease-in-out"]);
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
const LOCAL = /^--(room-|motion-ui|delay|rise|len|way-lit|lh-accent|hue-|tier-|idx-|it-|wb-|rl-|step-|lit|fr-|sl-|tone-|td-|d$|dy$|dx$|mx$|my$|sx$|sy$|o$)/;
const missing = [...used].filter(([v]) => !defined.has(v) && !LOCAL.test(v) && v !== "--color-");
console.log("defined", defined.size, "used", used.size);
/* every keyframe defined anywhere in the tree, and every one named by an
   `animation` shorthand or an `animation-name` */
const keyframes = new Set();
const namedBy = new Map();
const scan = (d) => { for (const f of readdirSync(d)) { const q = join(d, f); const st = statSync(q);
  if (st.isDirectory()) scan(q);
  else if (/\.(tsx?|css)$/.test(f)) {
    /* ⛔ 9V · COMMENTS ARE STRIPPED BEFORE THE ANIMATION SCAN, AND THE REASON IS
       THAT THIS GATE FAILED ON ITS OWN PROSE. A block comment reading
       "…shared-layout-animation (MotionScore S): one ring that travels…"
       matched `animation … :` and the scanner reported `the` and `so` as
       keyframes naming nothing. A gate that fails on the sentence explaining
       the code teaches everybody to stop writing the sentence. */
    const t = readFileSync(q, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
    for (const m of t.matchAll(/@keyframes\s+([\w-]+)/g)) keyframes.add(m[1]);
    for (const m of t.matchAll(/animation(?:-name)?\s*:\s*([^;`"'}]+)/g)) {
      for (const part of m[1].split(",")) {
        const tok = part.trim().split(/\s+/).find((w) => /^[a-zA-Z][\w-]*$/.test(w) && !RESERVED.has(w) && !/^(var|cubic-bezier|steps|linear)\(/.test(w));
        if (tok && !namedBy.has(tok)) namedBy.set(tok, []);
        if (tok) namedBy.get(tok).push(q);
      }
    } } } };
scan("src");
const dangling = [...namedBy].filter(([n]) => !keyframes.has(n));

if (!missing.length && !dangling.length) {
  console.log(`\n  TOKENS — every var() resolves, and every animation names a keyframe that exists (${keyframes.size} of them).\n`);
  process.exit(0);
}
if (dangling.length) {
  console.log(`\n  ANIMATIONS — ${dangling.length} naming a keyframe defined nowhere\n`);
  for (const [n, fs] of dangling) console.log("   ", n, "←", [...new Set(fs)].join(", "));
}
if (missing.length) {
  console.log(`\n  TOKENS — ${missing.length} referenced and defined nowhere\n`);
  for (const [v, fs] of missing) console.log("   ", v, "←", [...new Set(fs)].join(", "));
}
console.log("");
process.exit(1);
