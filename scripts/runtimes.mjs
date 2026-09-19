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

   ⛔ ROUND 15 · §M2 · AND THE HALF THAT WAS MISSING, WHICH THE BRIEF WAS RIGHT
   TO ASK FOR EVEN THOUGH ITS PREMISE WAS STALE. §M2 says *"walk holds ZERO
   checks for this today"* — it holds one, this file, since `BRIEF-14` S7. What
   it did NOT hold is the half that actually matters.

   **This file inventoried what is ON DISK. Disk is not resolution.** Nine
   copies in `node_modules` says nothing about which copy each IMPORTER gets:
   a hoist, a `paths` alias, a bundler `resolve.alias` or an npm dedupe can all
   change what the build hands a module without moving a single directory. The
   thing that breaks `Ticker` is not that two copies exist — it is that the APP
   and `motion-plus` resolve DIFFERENT ones, so their `MotionValue` classes are
   nominally distinct.

   So the second half below asks that question directly, with Node's own
   resolver — the same algorithm the bundler uses. For each watched package it
   resolves the specifier as the APP would and as each nesting package would,
   and reports which importers share a runtime and which do not. **That is the
   build-time check §M2 is after, and it is instant.**

   `node scripts/runtimes.mjs`, and it is run by `npm run walk`. */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";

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

/* ─── §M2 · WHAT EACH IMPORTER ACTUALLY RESOLVES ──────────────────────────────
   Disk says what exists; this says who gets what. An importer is a directory
   that imports one of the watched packages — the app root, and every package
   that nests a copy. Two importers on the SAME resolved path share a runtime;
   two on different paths do not, and that is the whole bug. */
const IMPORTERS = [
  ["the app", "."],
  ["motion-plus", "node_modules/motion-plus"],
  ["motion-plus-dom", "node_modules/motion-plus-dom"],
];

function resolvedBy(dir, spec) {
  try {
    const req = createRequire(resolve(dir, "package.json"));
    /* the package's own manifest, not its entry file — an entry can be a
       subpath export and two subpaths of one copy are still one runtime */
    return req.resolve(`${spec}/package.json`).replace(resolve(".") + "/", "");
  } catch {
    try {
      const req = createRequire(resolve(dir, "package.json"));
      const e = req.resolve(spec).replace(resolve(".") + "/", "");
      /* ⛔ THE LAST `node_modules/` SEGMENT, NOT THE FIRST. The first version
         used a greedy-from-the-left match and reported motion-plus's nested
         `motion-dom` as `node_modules/motion-plus` — which happens to still
         differ from the app's copy, so the verdict was right for the wrong
         reason. A check that is accidentally correct is a check that will be
         wrong the first time the tree changes shape. */
      const i = e.lastIndexOf("node_modules/");
      const tail = e.slice(i + "node_modules/".length);
      const name = tail.startsWith("@") ? tail.split("/").slice(0, 2).join("/") : tail.split("/")[0];
      return `${e.slice(0, i)}node_modules/${name}/package.json`;
    } catch { return null; }
  }
}

const graph = [];
for (const spec of [...WATCH].sort()) {
  const row = { spec, by: {} };
  for (const [who, dir] of IMPORTERS) row.by[who] = resolvedBy(dir, spec);
  graph.push(row);
}
const split = graph.filter((r) => {
  const paths = Object.values(r.by).filter(Boolean);
  return new Set(paths).size > 1;
});

if (process.argv.includes("--graph")) {
  for (const r of graph) {
    console.log(`  ${r.spec}`);
    for (const [who, p] of Object.entries(r.by)) console.log(`      ${who.padEnd(16)} ${p ?? "— does not import it"}`);
  }
  process.exit(0);
}

/* ⛔ THE PINNED RESOLUTION, 2026-09-19 — three packages the app and motion-plus
   resolve DIFFERENTLY. Same rule as the disk pin: this is not "fail while it is
   true", it is "fail when it CHANGES", because a permanently red gate is a gate
   everybody learns to skip. */
const SPLIT_EXPECTED = ["framer-motion", "motion", "motion-dom", "motion-utils"];

if (process.argv.includes("--pin")) {
  console.log("const EXPECTED = [");
  for (const f of found) console.log(`  ${JSON.stringify(f)},`);
  console.log("];");
  process.exit(0);
}

const missing = EXPECTED.filter((x) => !found.includes(x));
const extra = found.filter((x) => !EXPECTED.includes(x));

const splitNow = split.map((r) => r.spec).sort();
const splitChanged = JSON.stringify(splitNow) !== JSON.stringify([...SPLIT_EXPECTED].sort());

if (!missing.length && !extra.length && !splitChanged) {
  const nested = found.filter((x) => x.includes("node_modules/")).length;
  console.log(`\n  RUNTIMES — the known ${nested}-copy motion nest on disk, and the known`);
  console.log(`             ${splitNow.length}-package split at RESOLUTION. Unchanged. FOUND-NOT-FIXED.md ⑤.\n`);
  process.exit(0);
}

if (splitChanged) {
  console.log("\n  ⛔ RUNTIMES — WHAT THE BUILD RESOLVES HAS CHANGED, WHICH IS THE HALF THAT BITES.\n");
  console.log("  Two importers on different resolved paths do not share a `MotionValue`, and the");
  console.log("  failure is a component that stops SUBSCRIBING rather than one that throws.\n");
  for (const r of graph) {
    const paths = [...new Set(Object.values(r.by).filter(Boolean))];
    console.log(`    ${paths.length > 1 ? "SPLIT " : "shared"}  ${r.spec}`);
    for (const [who, p] of Object.entries(r.by)) console.log(`              ${who.padEnd(16)} ${p ?? "— does not import it"}`);
  }
  console.log(`\n  Expected split: ${SPLIT_EXPECTED.join(", ")}`);
  console.log(`  Found split:    ${splitNow.join(", ") || "none — the nest may be RESOLVED"}`);
  console.log("\n  `node scripts/runtimes.mjs --graph` prints the picture. If the nest is genuinely");
  console.log("  gone, FOUND-NOT-FIXED.md ⑤ comes out and `Ticker`'s `offset` prop becomes usable.\n");
  process.exit(1);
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
