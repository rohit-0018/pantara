/* ─── ROUND 14 · S7 · TWO MOTION RUNTIMES, AND IT HAS TO BE LOUD ─────────────

   ⛔ WHAT THIS IS FOR, AND WHY IT IS NOT A FIX.

   `motion-plus` pins motion 12.43 and this app runs 13.2, so npm nests a second
   copy of the entire motion runtime. The two `MotionValue` classes are
   structurally identical and NOMINALLY different, and the failure mode is the
   worst kind: a component that stops SUBSCRIBING rather than one that throws.
   Measured in round thirteen on `/venture/ostium` — `Ticker` detected a scroll
   offset built by the app's copy, stopped its own animation, and then never
   read it again: a constant `translateX(-792px)` through a 4,540px wall, no
   error, no warning, nothing in the console.

   `FOUND-NOT-FIXED.md` ⑤ holds the sizing and the condition. `BRIEF-14.md` S7
   says explicitly: do NOT add an `overrides` across a major version for the
   package supplying all twenty-five mechanisms. What is owed is that the nest
   is LOUD.

   ⛔ SO WHAT DOES "LOUD" MEAN FOR A CONDITION THAT IS TRUE TODAY AND MUST STAY
   TRUE UNTIL SOMEBODY ELSE FIXES IT?

   Not "fail while the nest exists" — that is a permanently red gate, and a gate
   that is always red is a gate everybody learns to skip, which is the opposite
   of loud. This PINS the nest instead. The expectation below is the exact
   picture as it stands, and the check fails on any DIFFERENCE:

     · a THIRD runtime appears — a new dependency drags in another copy, which
       is the failure this is really guarding against;
     · the nested versions MOVE — `motion-plus` publishing against motion 13 is
       the condition `FOUND-NOT-FIXED.md` ⑤ names for removing the workaround,
       and this is what tells somebody it happened;
     · the app's own version moves and the gap changes shape.

   Every one of those needs a person. Nothing else does.

   `node scripts/runtimes.mjs`, and it is run by `npm run walk`. */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

/* the packages whose identity matters — a second copy of any of these is a
   second `MotionValue`, a second `AnimatePresence` context, a second everything */
const WATCH = new Set(["motion", "motion-dom", "motion-utils", "framer-motion"]);

/* ⛔ THE PINNED PICTURE, 2026-09-19. Regenerate with `--pin` ONLY after reading
   `FOUND-NOT-FIXED.md` ⑤ and deciding the new shape is acceptable. */
const EXPECTED = [
  "framer-motion@12.43.0  motion-plus-dom/node_modules/framer-motion",
  "framer-motion@12.43.0  motion-plus/node_modules/framer-motion",
  "framer-motion@13.2.0  framer-motion",
  "motion-dom@12.43.0  motion-plus-dom/node_modules/motion-dom",
  "motion-dom@12.43.0  motion-plus/node_modules/motion-dom",
  "motion-dom@13.2.0  motion-dom",
  "motion-utils@12.39.0  motion-plus-dom/node_modules/motion-utils",
  "motion-utils@12.39.0  motion-plus/node_modules/motion-utils",
  "motion-utils@13.0.0  motion-utils",
  "motion@12.43.0  motion-plus-dom/node_modules/motion",
  "motion@12.43.0  motion-plus/node_modules/motion",
  "motion@13.2.0  motion",
];

function walk(dir, out = []) {
  let entries;
  try { entries = readdirSync(dir); } catch { return out; }
  for (const n of entries) {
    const p = join(dir, n);
    let st; try { st = statSync(p); } catch { continue; }
    if (!st.isDirectory()) continue;
    const pkg = join(p, "package.json");
    /* a package's own subpath folders carry a stub package.json with no name;
       only a real manifest counts as a copy */
    if (existsSync(pkg)) {
      try {
        const j = JSON.parse(readFileSync(pkg, "utf8"));
        if (j.name && WATCH.has(j.name) && j.version) {
          out.push(`${j.name}@${j.version}  ${p.replace(/^node_modules\//, "")}`);
        }
      } catch { /* an unreadable manifest is not a runtime */ }
    }
    if (n === "node_modules" || n.startsWith("@") || existsSync(join(p, "node_modules")) || dir === "node_modules") {
      walk(existsSync(join(p, "node_modules")) ? join(p, "node_modules") : p, out);
    }
  }
  return out;
}

const found = [...new Set(walk("node_modules"))].sort();

if (process.argv.includes("--pin")) {
  console.log("const EXPECTED = [");
  for (const f of found) console.log(`  ${JSON.stringify(f)},`);
  console.log("];");
  process.exit(0);
}

const missing = EXPECTED.filter((x) => !found.includes(x));
const extra = found.filter((x) => !EXPECTED.includes(x));

if (!missing.length && !extra.length) {
  const nested = found.filter((x) => x.includes("node_modules/")).length;
  console.log(`\n  RUNTIMES — the known ${nested}-copy motion nest, unchanged. FOUND-NOT-FIXED.md ⑤.\n`);
  process.exit(0);
}

console.log("\n  ⛔ RUNTIMES — THE MOTION DEPENDENCY PICTURE HAS CHANGED.\n");
console.log("  This is the fault `FOUND-NOT-FIXED.md` ⑤ describes, and it fails SILENTLY at runtime:");
console.log("  a component built against one copy stops subscribing to a value built against the");
console.log("  other. Nothing throws. Read ⑤ before touching anything.\n");
for (const x of extra) console.log(`    NEW      ${x}`);
for (const x of missing) console.log(`    GONE     ${x}`);
console.log("\n  If the new picture is correct — motion-plus publishing against motion 13 is the");
console.log("  condition ⑤ names — re-pin with `node scripts/runtimes.mjs --pin` and REMOVE the");
console.log("  three boundary casts it exists to justify: LifeMatches, VentureTape, ClerkDraft.\n");
process.exit(1);
