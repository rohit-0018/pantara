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
/* ⛔ COMMENTS ARE STRIPPED FIRST, AND THIS FILE ALREADY KNEW WHY — the note
   further down records the animation scan failing on the prose that explained
   the code. The var() scan had the same hole the moment it started reading
   this stylesheet: the comment above `.an-ans` names `var(--color-analyst)`
   to say WHY it is wrong to write, and the gate reported it as a fault. A
   gate that fails on the sentence explaining the code teaches everybody to
   stop writing the sentence. A commented-out `--x:` stops counting as
   defined for the same reason. */
const css = readFileSync("src/app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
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
/* ⛔ ROUND 15 · §M8 · AND THE STYLESHEET READS ITSELF, WHICH IT NEVER DID.
   This gate walked `.tsx?` only, so a `var(--x)` written INSIDE `globals.css`
   was never checked against the definitions three thousand lines above it —
   the one file where a missing token is most likely, because that is where
   tokens are written. Caught by writing three: `--color-analyst`,
   `--color-analyst-room` and `--color-analyst-deep`, all undefined, all
   resolving to nothing, and this gate reported a clean sheet on them. The
   twelve domain hues live in `palette.ts` as JavaScript and reach the page as
   inline custom properties, so a stylesheet naming one directly is always the
   mistake it looks like. */
for (const m of css.matchAll(/var\((--[a-z0-9-]+)\s*(,?)/g)) {
  if (m[2] === ",") continue;
  if (!used.has(m[1])) used.set(m[1], []);
  used.get(m[1]).push("src/app/globals.css");
}
/* set by a component on its own element, at the call site */
const LOCAL = /^--(room-|motion-ui|delay|rise|len|way-lit|lh-accent|hue-|tier-|idx-|it-|wb-|rl-|step-|lit|fr-|sl-|tone-|td-|d$|dy$|dx$|mx$|my$|sx$|sy$|o$)/;

/* ⛔ AND THE LOCALS ARE COLLECTED RATHER THAN GUESSED, which the stylesheet
   scan forced. A prefix regex was enough while only `.tsx` files were read —
   a component's own properties are written a few lines from where they are
   used. `globals.css` uses fifteen more that are set inline in a component
   three files away, and extending the regex for each would be a list that
   goes stale the first time somebody names one differently. Every property
   set as an inline style key anywhere in `src/**` is local by definition, and
   so is every one next/font declares as a `variable:`. */
const setInline = new Set();
const collect = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); const st = statSync(p);
  if (st.isDirectory()) collect(p);
  else if (/\.tsx?$/.test(f)) { const t = readFileSync(p, "utf8");
    for (const m of t.matchAll(/["'\[]\s*["']?(--[a-z0-9-]+)["']?\s*(?:as string\])?\s*[:\]]/g)) setInline.add(m[1]);
    for (const m of t.matchAll(/variable:\s*["'](--[a-z0-9-]+)["']/g)) setInline.add(m[1]);
  } } };
collect("src");
const missing = [...used].filter(([v]) => !defined.has(v) && !LOCAL.test(v) && !setInline.has(v) && v !== "--color-");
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
    /* ⛔ AND AN ANIMATION WRITTEN AS A JS STRING IS STILL AN ANIMATION. The
       char class stopped at a quote, so `animation: "join-flash 1800ms …"` in
       an inline style object captured nothing — and the new orphan check
       reported `join-flash` as worn by nothing while `Authored.tsx` wears it on
       every joined row. An opening quote is skipped now. */
    for (const m of t.matchAll(/animation(?:-name)?\s*:\s*["'`]?([^;`"'}\n]+)/g)) {
      for (const part of m[1].split(",")) {
        const tok = part.trim().split(/\s+/).find((w) => /^[a-zA-Z][\w-]*$/.test(w) && !RESERVED.has(w) && !/^(var|cubic-bezier|steps|linear)\(/.test(w));
        if (tok && !namedBy.has(tok)) namedBy.set(tok, []);
        if (tok) namedBy.get(tok).push(q);
      }
    } } } };
scan("src");
const dangling = [...namedBy].filter(([n]) => !keyframes.has(n));

/* ⛔ ROUND 16 · §J9 · AND THE SAME QUESTION THE OTHER WAY ROUND, WHICH THIS
   GATE HAS NEVER ASKED. It fails an `animation:` naming a keyframe that does
   not exist — a thing that fails silently. The mirror of that fails just as
   silently and is worse, because it LOOKS like work: a `@keyframes` block
   written, commented, and named by no animation anywhere.

   Found four on the first run. `mono-float` and `mono-spark` came with a
   `prefers-reduced-motion` rule switching them off — the courtesy of disabling,
   for somebody who asked for less motion, an animation that was never running.
   `draw-line` and `dots` were each explained in a comment above the block.
   Nothing in the product has ever worn any of them.

   ⚑ `BRIEF-16` §③ J9: a mechanism that does not survive `npm run measure` is
   DELETED, not tuned. One that never rendered at all does not need measuring. */
const orphans = [...keyframes].filter((k) => !namedBy.has(k));

if (!missing.length && !dangling.length && !orphans.length) {
  console.log(`\n  TOKENS — every var() resolves, every animation names a keyframe that exists, and every keyframe is worn by something (${keyframes.size} of them).\n`);
  process.exit(0);
}
if (orphans.length) {
  console.log(`\n  KEYFRAMES — ${orphans.length} defined and worn by nothing\n`);
  for (const k of orphans) console.log("   ", k);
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
