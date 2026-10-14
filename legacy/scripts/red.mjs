/* ─── ROUND 19 · S6 · THE DEMONSTRATION, NOT THE CAPABILITY ─────────────────

   ⛔ **THE ROW'S SELF-TEST CLAUSE: *a gate that has never been driven to fail
   does not count as a gate that can fail. The capability and the demonstration
   are two claims and this round owes both.***

   **Eight gates in `walk` hold a non-zero exit that nobody has ever seen.** This
   injures the tree, runs the gate, asserts it goes red, and puts the tree back.

   ⚑ **IT RESTORES FROM `git`, NOT FROM A COPY IN MEMORY.** *A harness that
   breaks a tree and then restores it from its own variable is one crash away
   from leaving the product broken.* `git checkout -- <path>` is exact, and it
   runs in a `finally`. **It refuses to start on a dirty tree**, because
   restoring a file it did not write is the same accident in reverse.          */
import { execSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const dirty = execSync("git status --porcelain", { encoding: "utf8" }).trim();
if (dirty && !process.argv.includes("--force")) {
  console.log("\n  ⛔ THE TREE IS DIRTY. This harness restores files with `git checkout --`,");
  console.log("     which would throw away uncommitted work. Commit first.\n");
  console.log(dirty.split("\n").slice(0, 8).map((l) => "     " + l).join("\n") + "\n");
  process.exit(2);
}

const append = (file, text) => { const s = readFileSync(file, "utf8"); writeFileSync(file, s + text); return file; };
/* ⛔ AN INJURY THAT REPLACES RATHER THAN APPENDS. *Some faults cannot be added
   to the end of a file — a branch that tells the truth has to be made to lie
   where it stands.* **It throws if the anchor has moved, so an injury that
   silently stopped injuring is impossible.** */
const swap = (file, from, to) => {
  const s = readFileSync(file, "utf8");
  if (!s.includes(from)) throw new Error(`red: the anchor in ${file} has moved — this injury no longer injures`);
  writeFileSync(file, s.replace(from, to));
  return file;
};

/* ⛔ ONE INJURY PER GATE, each shaped like the real fault it was written for. */
const CASES = [
  { gate: "dead", args: [],
    why: "a class nobody renders",
    hurt: () => append("src/app/globals.css", "\n.red-selftest-class-nobody-renders { color: red; }\n") },
  { gate: "vars", args: [],
    why: "a token referenced and defined nowhere",
    hurt: () => append("src/app/globals.css", "\n.red-selftest-var { color: var(--red-selftest-token-that-does-not-exist); }\n") },
  { gate: "type", args: [],
    why: "a fontSize off the nine rungs",
    hurt: () => append("src/components/prim.tsx", "\nexport const RedSelftestOffScale = () => <span style={{ fontSize: 13.7 }}>off the scale</span>;\n") },
  { gate: "atrest", args: [],
    why: "a keyframe whose first frame hides",
    hurt: () => append("src/app/globals.css",
      "\n@keyframes red-selftest-hide { from { opacity: 0; } to { opacity: 1; } }\n"
      + ".idx-chip b { animation: red-selftest-hide 1s 3s backwards; }\n") },
  { gate: "mechanisms", args: ["--gate", "--floor", "999"],
    why: "the Motion+ floor raised past what the product holds",
    hurt: () => null },
  /* ⛔ ROUND 30 · M3 · AND THIS ONE IS THE LIE THE ROW EXISTS TO CATCH. *A
     provider that refuses, reported as a delivery — the single sentence "a
     failed send says so rather than claiming delivery" is about.* ⚑ **It needs
     no server and touches no seeded row: `mails` runs the act against its own
     temp `PANTARA_DB_DIR`.** */
  { gate: "mails", args: [],
    why: "a refused send reported as a delivery",
    hurt: () => swap("src/lib/db/mail.ts",
      `      : { ok: false, says: "The mail provider refused it, so nothing was sent to that address." };`,
      "      : { ok: true, says: `A six-digit code is on its way to ${email}.` };") },
  /* ⛔ ROUND 30 · M4 · THE FAULT THAT TOOK THE WHOLE PHONE DOWN. *A surface
     with no hue of its own — which is how `projects` shipped, and below 900px
     the sheet is the only way to reach any tab.* ⚑ **Driven both ways when it
     was written: with the bare lookup restored it also empties the sheet on
     every route.** */
  { gate: "phone", args: [],
    why: "a surface with no hue of its own",
    hurt: () => swap("src/lib/palette.ts", "  projects:   SURFACE_HUE_MAKE,\n", "") },
  /* ⛔ ROUND 30 · M6 · THE FAULT THAT PUT 120 OF 120 AGREED JOBS ON THE MARKET
     AT ZERO. *`startCut` storing the cutter's raw rows, so the price the member
     agreed to lived only on the render.* ⚑ **A browser version of this gate
     stayed GREEN on this exact injury, because it pressed `Post the block` —
     the `postBrick` path — and never called `startCut` at all.** */
  { gate: "cut", args: [],
    why: "a cut stored unpriced, so the agreed figure is never written down",
    hurt: () => swap("src/server/acts/startCut.ts",
      "JSON.stringify(price(cut.rows))", "JSON.stringify(cut.rows)") },
  /* ⛔ ROUND 32 · P2 · THE MEMBER NAVIGATION OFFERED TO A STRANGER. *Twenty of
     its twenty-one places bounce, and it is INVISIBLE to a static read — the
     sheet is `<AnimatePresence>{open && …}`, so it has to be pressed. Driven:
     the injury fires at 390 and not at 1440, which is exactly the blind spot
     `npm run door` has.* */
  { gate: "front", args: [],
    why: "the member navigation sheet offered to a signed-out visitor",
    hurt: () => swap("src/components/MobileNav.tsx",
      "  if (!signedIn) return null;\n\n  return (", "  return (") },
  /* ⛔ ROUND 31 · P2 · THE MIGRATIONS NOT TRAVELLING. *An EXCLUDE rather than a
     removed include, because this Next traces them anyway — `@vercel/nft`
     analyses `fs` usage and `pg.ts` does `readdirSync(join(process.cwd(), …))`.
     Driven: exclude alone ships ZERO of the 27 and the shipped product boots
     with an empty schema.* ⚑ **It needs a build, so it is named here and run by
     hand rather than in the harness** — `npm run red` must stay something a
     builder runs between commits. */
];

/* ⛔ AND THE FOUR THAT ARE NOT HERE, NAMED RATHER THAN QUIETLY OMITTED:
     `travel`    — its injury is a config change plus a two-minute `next build`,
                   and this harness runs between commits. **Driven by hand
                   2026-09-25: `outputFileTracingExcludes` alone ships 0 of 27
                   and the gate goes red on every one.**
     `idiolect`  — it fails on the VARIANCE of how members write. Injuring it
                   means writing fake posts into the seeded record, which
                   `npm run seed` would then correctly report as a re-roll.
     `runtimes`  — it pins the installed motion nest and fails on any change to
                   it. Injuring it means mutating `node_modules`.
     `spec`      — it drives 14 probes against `MANIFEST.tsv`; injuring it is a
                   manifest edit, which is cheap, but the manifest is the
                   founder's record of what is built and this harness does not
                   write to it.
   **All three hold a real non-zero exit and all three are unproven. That is
   stated in `ROUND-19.md` rather than hidden behind a green.** */

let failed = 0;
console.log("\n  RED — every gate injured, and required to go red\n");
for (const c of CASES) {
  let touched = null;
  try {
    touched = c.hurt();
    const r = spawnSync("node", [`scripts/${c.gate}.mjs`, ...c.args], { encoding: "utf8" });
    const red = r.status !== 0;
    if (!red) failed++;
    console.log(`    ${red ? "✓" : "✗"}  ${c.gate.padEnd(12)} exit ${String(r.status).padStart(2)}  ${c.why}`);
  } finally {
    if (touched) execSync(`git checkout -- ${touched}`);
  }
}
console.log("");
if (failed) console.log(`  ⛔ ${failed} gate${failed === 1 ? "" : "s"} STAYED GREEN ON AN INJURED TREE.\n`);
else console.log("  Every gate above has now printed a failure at least once.\n");
process.exit(failed ? 1 : 0);
