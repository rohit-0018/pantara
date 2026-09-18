/* ─── ROUND ELEVEN · G1 · FOUR GATES FOR FOUR SHAPES THAT NO GATE COULD SEE ───

   `BRIEF-11.md` §⑦: four mechanisms found dead or lying in 9V, none of which
   any gate could see. Each gets a check here, and `§FOUR-V` requires each be
   DRIVEN TO FAIL ONCE, deliberately, before its pass is believed — the
   failures are recorded in the commit.

   ⛔ THE ARGUMENT FOR THIS FILE IS MY OWN, FROM 9V's §F: *"that is how a
   product stops being one product — not by anybody disagreeing, but by
   everybody agreeing separately."* **A gate is how agreeing separately stops
   being possible.**

   ① A DECLARED MECHANISM THAT RENDERS NOTHING — a `<style>`/CSS class that
     nothing in the tree uses. Found as `.thinking` in the Analyst: three
     rules and a provenance note for a class nobody rendered.
   ② A CUSTOM PROPERTY NOTHING READS — found as `--motion-ui-gain`, emitted
     under a comment reading "every duration in the product multiplies by
     this", multiplied by nothing.
   ③ AN INLINE PROPERTY THAT DEFEATS A MEDIA QUERY — found as
     `--motion-ui-pace: 1`, emitted from the theme onto the root element,
     silently beating the `@media` rule that set it to 0.84.
   ④ A THREE-KEYFRAME ANIMATION ON A SPRING — Motion refuses it outright, so
     the animation never runs. Found on the Approve tick: the product's most
     important act, landing with nothing.                                    */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const CSS = "src/app/globals.css";
const css = readFileSync(CSS, "utf8");
const src = [];
const scan = (d) => {
  for (const f of readdirSync(d)) {
    const q = join(d, f);
    if (statSync(q).isDirectory()) scan(q);
    else if (/\.tsx?$/.test(f)) src.push([q, readFileSync(q, "utf8")]);
  }
};
scan("src");
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, " ");
const allSrc = src.map(([, t]) => strip(t)).join("\n");
const bareCss = strip(css);

const fail = [];

/* ① a class defined in the stylesheet that nothing renders */
{
  /* only classes the product owns: skip element/attribute/pseudo selectors and
     the motion-ui vendored namespace, which is styled by its own package */
  const declared = new Set();
  for (const m of bareCss.matchAll(/^\s*\.([a-z][a-z0-9-]{2,})\b[^{]*\{/gmi)) declared.add(m[1]);
  const SKIP = /^(motion|sr-only|noscroll|display|fig|ink|hide|show|arrive|grow|area|dp|tape|number)/;
  /* ⛔ A CLASS BUILT IN A TEMPLATE IS STILL RENDERED. `className={`fr fr-${kind}`}`
     never contains the literal "fr-halo", so a plain search calls four live
     classes dead. Every `x-${…}` prefix in the source is collected and a class
     under one of them is treated as reachable — which is the honest limit of a
     static check, and stating the limit is the difference between a gate and a
     guess. */
  const prefixes = new Set();
  for (const m of allSrc.matchAll(/([a-z][a-z0-9]*-)\$\{/g)) prefixes.add(m[1]);
  const composed = (c) => [...prefixes].some((p) => c.startsWith(p));
  const unused = [...declared].filter((c) => !SKIP.test(c) && !allSrc.includes(c) && !composed(c));
  if (unused.length) fail.push(["① a CSS class nothing renders", unused]);
}

/* ② a custom property defined or emitted and never read */
{
  const defined = new Set();
  for (const m of bareCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gmi)) defined.add(m[1]);
  for (const m of allSrc.matchAll(/vars\["(--[a-z0-9-]+)"\]/g)) defined.add(m[1]);
  for (const m of allSrc.matchAll(/`--motion-ui-([a-z-]+)-\$\{name\}`/g)) defined.add("--motion-ui-" + m[1]);
  const read = new Set();
  for (const t of [bareCss, allSrc]) for (const m of t.matchAll(/var\(\s*(--[a-z0-9-]+)/g)) read.add(m[1]);
  /* ⛔ TWO EXEMPTIONS, AND BOTH ARE ARGUED RATHER THAN CONVENIENT.
     · a property emitted per-token by a loop is read by name at the call site;
     · **`--color-*` and `--t-*` are COMPLETE VOCABULARIES, not mechanisms.**
       The twelve domain hues are one per field and the set being complete is
       the point — `--color-d-cm` is currently named by no surface, and
       deleting it would leave eleven hues for twelve fields. `CLAUDE.md §②`
       puts the palette out of scope in any case. The `--t-*` rungs mirror
       `lib/type.ts`, and a mirror with a rung missing is not a mirror.
     ⚑ This gate is for dead MECHANISMS. A vocabulary with an unused word is a
     different thing from a mechanism with nothing behind it, and a gate that
     cannot tell them apart would have this round deleting a domain hue. */
  const LOOPED = /^--motion-ui-(transition|stagger|travel|scale)/;
  const VOCAB = /^--(color|t)-/;
  const orphan = [...defined].filter((p) => !read.has(p) && !LOOPED.test(p) && !VOCAB.test(p));
  if (orphan.length) fail.push(["② a custom property nothing reads", orphan.slice(0, 12)]);
}

/* ③ an inline custom property that a media query also sets */
{
  /* ⛔ BRACE-COUNTED, AND THE FIRST VERSION WAS NOT. `@media …{ … \n}` matched
     past the end of the block and swallowed the rules after it, so `--rise`
     — set in a plain `.cv-bar` rule — was reported as an inline property
     defeating a media query it has nothing to do with. A gate that reports a
     fault that is not there is the same failure as one that misses a fault
     that is: both teach the reader to stop believing it. */
  const inMedia = new Set();
  for (const at of bareCss.matchAll(/@media[^{]*\{/g)) {
    let i = at.index + at[0].length, depth = 1;
    while (i < bareCss.length && depth > 0) {
      if (bareCss[i] === "{") depth++;
      else if (bareCss[i] === "}") depth--;
      i++;
    }
    const body = bareCss.slice(at.index + at[0].length, i - 1);
    for (const m of body.matchAll(/(--[a-z0-9-]+)\s*:/g)) inMedia.add(m[1]);
  }
  const emitted = new Set();
  for (const m of allSrc.matchAll(/vars\["(--[a-z0-9-]+)"\]/g)) emitted.add(m[1]);
  for (const m of allSrc.matchAll(/\["(--[a-z0-9-]+)" as string\]/g)) emitted.add(m[1]);
  const beaten = [...emitted].filter((p) => inMedia.has(p));
  if (beaten.length) fail.push(["③ an inline property that defeats its own media query", beaten]);
}

/* ④ a three-keyframe animation given a spring */
{
  const bad = [];
  for (const [q, t] of src) {
    const b = strip(t);
    /* animate={{ … [a, b, c] … }} transition={<something with stiffness>} */
    for (const m of b.matchAll(/animate=\{\{[\s\S]{0,400}?\[[^\]]*,[^\]]*,[^\]]*\][\s\S]{0,400}?\}\}\s*\n?\s*transition=\{([\s\S]{0,200}?)\}/g)) {
      const tr = m[1];
      const spring = /stiffness|damping|type:\s*["'`]spring/.test(tr)
        || /T\.[a-z]+|theme\.transitions\.[a-z]+(?!\.)/.test(tr);
      if (spring && !/duration/.test(tr)) {
        bad.push(`${q}:${b.slice(0, m.index).split("\n").length}`);
      }
    }
  }
  if (bad.length) fail.push(["④ a 3-keyframe animation on a spring — Motion refuses it outright", bad.slice(0, 8)]);
}

if (!fail.length) {
  console.log("\n  DEAD — no unrendered class, no unread property, no inline override of a media query, no spring given three keyframes.\n");
  process.exit(0);
}
for (const [what, rows] of fail) {
  console.log(`\n  ${what}  (${rows.length})\n`);
  for (const r of rows) console.log(`    ${r}`);
  if (rows.length >= 12) console.log("    … the list is capped at twelve; fix these and re-run");
}
console.log();
process.exit(1);
