/* ─── RULE 14 · EVERY ANIMATION NAMES ITS SOURCE ─────────────────────────────

   An audit of this build found 197 animation mechanisms and fourteen with no
   provenance at all — including five infinite-looping avatar frames rendering
   on every screen and appearing in no design record. Unattributed motion is
   what reads as generated, and a rule nobody can run is a rule nobody keeps.

   A MECHANISM is something that MOVES ON ITS OWN or on a gesture:
     · a `@keyframes` block
     · a Motion element carrying animate / initial / variants / whileHover /
       whileTap / whileInView / whileDrag / drag / layout
     · a call to animate() / useSpring() / useScroll() / useTransform() /
       useAnimationFrame() / useTime()
     · a CSS `animation:` shorthand naming a keyframe

   A plain `transition:` on a hover colour is NOT a mechanism. It is a property
   change with a duration, it cannot loop, and treating it as one would make
   this rule unreadable and therefore unkept.

   PROVENANCE is a comment ANYWHERE ABOVE the mechanism in the same file naming
   where it came from: a Motion+ example or doc URI, a Motion UI section, a
   MotionScore grade, a refero screen or style, or an explicit `Reference:` /
   `SOURCE:` line.

   Above, not within forty lines: this codebase attributes at the top of a file
   and then builds, and Nav.tsx — which carries a full reference lock naming the
   refero style its rail came from — failed a forty-line window purely because
   the header sits ninety lines above the element it explains. A rule that
   punishes the house style is a rule that gets deleted.                       */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

const MECHANISMS = [
  [/@keyframes\s+([\w-]+)/g, (m) => `@keyframes ${m[1]}`],
  [/\banimation:\s*([^;"'`\n]+)/g, (m) => `animation: ${m[1].trim().slice(0, 44)}`],
  [/<motion\.(\w+)/g, (m) => `<motion.${m[1]}`],
  [/\b(whileHover|whileTap|whileInView|whileDrag|whileFocus)\s*=/g, (m) => m[1]],
  [/\b(useSpring|useScroll|useTransform|useAnimationFrame|useTime|useMotionTemplate)\s*\(/g, (m) => `${m[1]}()`],
  [/(?<![.\w])animate\s*\(/g, () => "animate()"],
  [/<AnimatePresence/g, () => "<AnimatePresence>"],
  /* ⛔ ROUND NINE §S2 · SMIL IS AN ANIMATION AND THIS RULE COULD NOT SEE IT.
     `/flows` carried an `<animateMotion>` token that never moved — measured, 60
     samples over 2.4s and every circle was born at its destination — and
     `node scripts/provenance.mjs` returned ZERO findings for `FlowCanvas.tsx`,
     because none of the patterns above matches an SVG animation element. So the
     one animation on that tab that did not work was also the one animation the
     provenance rule had never read. Three tags, and the class closes.
     (The token itself is gone — motion://examples/react/motion-path replaces it
     with `offsetPath` — but the blind spot was the finding.) */
  [/<(animate|animateMotion|animateTransform|set)\b/g, (m) => `<${m[1]}> (SMIL)`],
  /* and CSS offset-path / offset-distance, which is how it is done now */
  [/\boffsetPath\s*:/g, () => "offsetPath:"],
];

const PROVENANCE = [
  /motion:\/\//i, /motion\.dev/i, /examples\.motion\.dev/i, /MotionScore/i,
  /\brefero\b/i, /Reference:/i, /SOURCE:/i, /Motion UI/i, /motion\.theme/i,
  /Motion's\s+\w/i, /@motion\//i,
];



function files(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...files(p));
    else if (/\.(tsx?|css)$/.test(name)) out.push(p);
  }
  return out;
}

export function provenanceFindings() {
  const findings = [];
  for (const file of files(SRC)) {
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    const rel = relative(ROOT, file);

    /* ⛔ TRACK THE BLOCK COMMENT, DO NOT GUESS AT ITS LINES.
       This codebase writes long `/* ... *\/` headers whose continuation lines
       carry no marker at all, so a per-line test for `//` or `*` called them
       code. Nav.tsx — which opens with a full reference lock naming the refero
       style its rail was built from — failed this rule for that reason alone.
       A rule that cannot read the house comment style is measuring itself. */
    let inBlock = false;
    const sourced = lines.map((l) => {
      const wasIn = inBlock;
      const opens = l.lastIndexOf("/*"), closes = l.lastIndexOf("*/");
      if (opens > -1 && opens > closes) inBlock = true;
      else if (closes > -1 && closes > opens) inBlock = false;
      const isComment = wasIn || inBlock || /^\s*(\/\/|<!--)/.test(l) || l.includes("/*") || l.includes("//");
      return isComment && PROVENANCE.some((r) => r.test(l));
    });

    const seen = new Set();
    let inC = false;
    lines.forEach((line, i) => {
      const wasIn = inC;
      const o = line.lastIndexOf("/*"), c = line.lastIndexOf("*/");
      if (o > -1 && o > c) inC = true; else if (c > -1 && c > o) inC = false;
      if (wasIn || /^\s*(\/\/|\*)/.test(line)) return;        /* the comment itself */
      for (const [re, label] of MECHANISMS) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(line))) {
          const what = label(m);
          const key = `${rel}:${what}`;
          if (seen.has(key)) continue;
          seen.add(key);
          /* A TS/TSX file states its reference at the top and then builds, so
             a header covers the file. A STYLESHEET is a list of independent
             blocks with their own comments — one line at the top of 500 lines
             covering every keyframe in it would make this rule decorative, so
             a stylesheet is checked against the thirty lines above the block. */
          const from = /\.css$/.test(file) ? Math.max(0, i - 30) : 0;
          let covered = false;
          for (let k = from; k <= i; k++) if (sourced[k]) { covered = true; break; }
          if (!covered) findings.push({ file: rel, line: i + 1, what });
        }
      }
    });
  }
  return findings;
}
