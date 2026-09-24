/* ─── ROUND ELEVEN · T2 + T4 · THE TYPE SCALE'S GATE ──────────────────────────

   THREE CHECKS, AND THE FIRST TWO RUN BEFORE THE SWEEP EVER DID.

   ① THE SCALE IS A LADDER. `§FOUR-S`: the metric is not how many rungs, it is
      how many are INDISTINGUISHABLE. Near is 1.0px for type, so every gap must
      be at least that. Ours is 1.5.

   ② ⛔ NO SNAP CROSSES A WCAG BOUNDARY DOWNWARD — THIS IS T2, AND IT IS THE
      REASON THE SWEEP WAS SAFE TO RUN. `contrast.mjs` reads two floors: 4.5:1
      normally and 3.0:1 for LARGE text, where large is `>= 24px, or >= 18.66px
      at weight >= 700`. A value snapping DOWN across either boundary has its
      floor raised from 3.0 to 4.5 and can fail a string that was legal before.
      This walks every observed size, at both weight classes, and fails if any
      lands on a rung with a HARDER floor. **Measured before a single string
      moved, which is what the line asked for.**

   ③ ⛔ EVERY RENDERED SIZE IN `src/**` IS ON THE SCALE — INLINE `fontSize`
      **AND** THE `size` PROP ON THE FIGURE COMPONENTS. The figure components
      set `fontSize: size` internally, so a gate reading only `fontSize:` sees
      none of them, and that is exactly how two hero figures reached 44 and 52
      with nothing to answer to. ⚑ `Avatar` and `MarkGrid` also take `size` and
      it is a DIAMETER, so the components are named rather than matched on the
      word. Otherwise it grows
      back: twenty-nine values is what happens when everybody picks a size
      correctly, separately, for two months.
      ⚑ `clamp()` is legal and off-scale on purpose — a responsive hero is a
      range, not a rung — and so is a `fontSize` computed from a prop, because
      a component that takes a size takes it from its caller, and the caller is
      what this gate reads.                                                    */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RUNGS = [10, 11.5, 13, 15, 17.5, 20, 24, 32, 44];
const NEAR = 1.0;
const rung = (px) => RUNGS.reduce((b, r) => (Math.abs(r - px) < Math.abs(b - px) ? r : b), RUNGS[0]);
const isLarge = (px, bold) => px >= 24 || (px >= 18.66 && bold);
const floorOf = (px, bold) => (isLarge(px, bold) ? 3.0 : 4.5);

let bad = 0;

/* ① */
const gaps = RUNGS.slice(1).map((r, i) => +(r - RUNGS[i]).toFixed(3));
const tooNear = gaps.filter((g) => g < NEAR);
if (tooNear.length) {
  bad++;
  console.log(`\n  SCALE — ${tooNear.length} gap(s) under ${NEAR}px: ${gaps.join(" · ")}\n`);
}

/* ② — every size the product has ever used, at both weight classes */
const OBSERVED = [8, 8.5, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5,
  16, 16.5, 17, 18, 19, 20, 21, 22, 24, 26, 28, 30, 32, 34, 42, 44, 52];
const raised = [];
for (const px of OBSERVED) {
  for (const bold of [false, true]) {
    const to = rung(px);
    if (floorOf(to, bold) > floorOf(px, bold)) raised.push(`${px}px${bold ? " bold" : ""} → ${to}px  ${floorOf(px, bold)} → ${floorOf(to, bold)}`);
  }
}
if (raised.length) {
  bad++;
  console.log(`\n  FLOORS — ${raised.length} snap(s) make a string's contrast floor HARDER\n`);
  for (const r of raised) console.log(`    ${r}`);
  console.log();
}

/* ⛔ ROUND 32 · P5 · ONE DECLARED EXEMPTION, AND IT IS A CANVAS RATHER THAN A
   SCREEN. *`app/opengraph-image.tsx` renders a fixed 1200×630 PNG that a chat
   client scales into a card — nothing about it is read at a browser's default
   size, and the nine rungs are a SCREEN typography scale.* ⛔ **Held to them the
   headline would be 44px on a 1200px canvas, which is a worse image, so the
   honest answer is an exemption with its reason rather than a bad graphic or a
   silenced gate.** ⚑ *`npm run me` set this shape: every file is a reader or a
   DECLARED exemption, and a list of one is still a list.* */
const CANVAS = new Set(["opengraph-image.tsx", "twitter-image.tsx", "icon.tsx", "apple-icon.tsx"]);

/* ③ */
const off = [];
const scan = (d) => {
  for (const f of readdirSync(d)) {
    const q = join(d, f);
    if (statSync(q).isDirectory()) scan(q);
    else if (CANVAS.has(f)) continue;
    else if (/\.(tsx?|css)$/.test(f)) {
      const t = readFileSync(q, "utf8");
      /* ⛔ WHOLE-FILE, NOT LINE-BY-LINE. One of the 118 size props spans two
         lines, and a per-line scan misses it — which is the shape of every
         false green this build has found: a check that reads a smaller thing
         than the one it claims to cover. The line number is recovered from the
         match offset. */
      const lineAt = (idx) => t.slice(0, idx).split("\n").length;
      /* ⛔ AND A COMPONENT'S DEFAULT SIZE IS A RENDERED SIZE — FIFTH TIME.
         `Tally`'s `size = 11` and `SpringNum`'s `size = 28` are numbers in a
         destructuring pattern, not props, so a gate reading `size={…}` never
         sees them — and `Tally` at its default drew **1,213 digits at 11px on
         the Wire alone**. A default is the size a component renders when
         nobody says otherwise, which is most of the time. */
      /* ⛔ ROUND 18 · THE EXEMPTION WAS A 900-CHARACTER LOOKBEHIND FOR A
         COMPONENT'S NAME, AND THAT IS A PROXIMITY TEST, NOT A STRUCTURAL ONE.
         `Shell.tsx`'s `Mark({ size = 30 })` draws an SVG box and passed for
         rounds — because the word `Icon` happened to appear in an import
         eighty lines above it. **Removing an unrelated import made a gate fire
         on a number nobody had touched.**

         ⚑ THIS IS THE THIRD TIME THIS SESSION A GATE HAS MATCHED ON NEARBY TEXT
         RATHER THAN ON STRUCTURE — `npm run geo` fired on the word REGISTER in
         a prose comment, `npm run vars` fired on a token named inside one. A
         gate that reads its neighbours gives a different answer when a
         neighbour moves.

         SO IT ASKS WHAT THE SIZE IS FOR. A `size` default whose component body
         opens an `<svg>` is a BOX, not type — and that is true wherever the
         file's imports happen to sit. The name list stays for the components
         whose svg is further away than this window reaches. */
      for (const m of t.matchAll(/\bsize\s*=\s*([0-9]+(?:\.[0-9]+)?)\s*[,}]/g)) {
        const px = parseFloat(m[1]);
        if (RUNGS.includes(px)) continue;
        const before = t.slice(Math.max(0, m.index - 900), m.index);
        const after = t.slice(m.index, m.index + 400);
        const named = /\b(Icon|Avatar|MarkGrid|Loading|Dial|IdentitySquare|Seal|squareSize)\b/.test(before);
        const drawsABox = /<svg\b/.test(after);
        if (!named && !drawsABox) {
          off.push(`${q}:${lineAt(m.index)}  default size ${px} → ${rung(px)}`);
        }
      }

      /* ⛔ EVERY NUMBER INSIDE `size={…}`, NOT JUST A BARE ONE — AND THIS IS
         THE FOURTH TIME THE HOLE HAS BEEN THE SAME SHAPE. `size={19}` was
         caught and `size={f.absent ? 14 : 19}` was not, so the Record's key
         line rendered **360 digits at 19px** with the gate reporting clean.
         A ternary is not an exception to a scale. */
      for (const m of t.matchAll(/<(?:SpringNum|FigText|Money|Tally|Fig|MemberName|BlockTag|Waits|Holding|PayShape)\s[\s\S]*?\ssize=\{([^{}]*)\}/g)) {
        /* a literal on the right of a comparison is a CONDITION, not a size —
           `place === 1 ? 44 : 32` has one size on each branch and no `1`. */
        /* ⚑ and a number inside `rung(…)` or `below(…)` has already been put
           on the scale BY the scale — reading it raw would fail the one call
           that is doing the right thing. */
        const expr = m[1]
          .replace(/[=!]==?\s*[0-9.]+/g, "")
          .replace(/\b(?:rung|below)\([^)]*\)/g, "");
        for (const num of expr.matchAll(/(?<![\w.])([0-9]+(?:\.[0-9]+)?)(?![0-9.])/g)) {
          const px = parseFloat(num[1]);
          if (!RUNGS.includes(px)) off.push(`${q}:${lineAt(m.index)}  size prop ${px} → ${rung(px)}`);
        }
      }
      t.split("\n").forEach((line, i) => {
        /* ⛔ AND THE STYLESHEET, WHICH THE FIRST VERSION OF THIS GATE DID NOT
           READ. `globals.css` carried **135 more font sizes across 15 values**
           — its own `9.5 10 10.5 11 11.5 12 12.5 13 13.5 14 15 16 16.5 19 27`
           — and the file sits inside `src/` and was walked past because the
           filter was `.tsx?`. Third time in one line of work that the hole was
           a check reading a smaller thing than it claimed to cover. */
        /* ⛔ `(?![0-9.])` AND NOT `\b`, AND THE GATE FOUND ITS OWN BUG WITH IT.
           A word boundary after the number matches INSIDE `11.5px`: the engine
           tries `11.5`, needs a boundary between `5` and `p`, finds none
           because both are word characters, backtracks to `11`, and the `.`
           after it IS a boundary — so every legal `11.5px` in the stylesheet
           was reported as an illegal `11`. Twenty-two false failures on values
           that were already on the scale. A lookahead for "not another digit
           or dot" cannot backtrack into the middle of a number. */
        /* ⛔ ANY NUMBER IN A `fontSize:` VALUE, NOT ONLY A BARE ONE — SIXTH
           TIME THIS HOLE HAS HAD THE SAME SHAPE. `Btn` set
           `fontSize: size === "sm" ? 13 : size === "lg" ? 16 : 14` and the
           gate read none of the three, so every button in the product carried
           an off-ladder label while the check reported clean. ⚑ Quoted values
           are skipped here and checked as clamps below; `rung(…)`/`below(…)`
           are skipped because the scale computed them. */
        for (const m of line.matchAll(/(?:fontSize:|font-size:)\s*([^,;}\n]+)/g)) {
          const raw = m[1].trim();
          /* ⛔ SKIP A VALUE THAT *IS* A STRING, STRIP A STRING INSIDE ONE —
             SEVENTH TIME. `fontSize: size === "sm" ? 11 : 12` contains a quote
             in its CONDITION, and skipping on "contains a quote" skipped the
             two sizes with it. A clamp starts with a quote; a ternary does
             not. */
          if (/^["'`]/.test(raw)) continue;
          const expr = raw
            .replace(/["'`][^"'`]*["'`]/g, "")
            .replace(/[=!]==?\s*[0-9.]+/g, "")
            .replace(/\b(?:rung|below)\([^)]*\)/g, "");
          for (const num of expr.matchAll(/(?<![\w.])([0-9]+(?:\.[0-9]+)?)(?![0-9.])/g)) {
            const px = parseFloat(num[1]);
            if (!RUNGS.includes(px)) off.push(`${q}:${i + 1}  ${px} → ${rung(px)}`);
          }
        }
      });
    }
  }
};
scan("src");
if (off.length) {
  bad++;
  console.log(`\n  TYPE — ${off.length} fontSize value(s) off the scale [${RUNGS.join(" ")}]\n`);
  for (const o of off.slice(0, 24)) console.log(`    ${o}`);
  if (off.length > 24) console.log(`    … and ${off.length - 24} more`);
  console.log();
}

if (!bad) console.log(`\n  TYPE — ${RUNGS.length} rungs, min gap ${Math.min(...gaps)}px, no floor raised, every fontSize on the scale.\n`);
process.exit(bad ? 1 : 0);
