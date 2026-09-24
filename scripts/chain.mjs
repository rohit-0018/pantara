/* ─── ROUND 29 · N6 · THE GATE CHAIN REPORTS EVERY LINK ─────────────────────

   ⛔ **THE ROW'S END:** *"one invocation produces a verdict for all links; each
   verdict says which of measured-clean, measured-faulty or could-not-measure it
   is; every link behind the old stop has a recorded result on a tree whose
   state is known."*

   > # ⛔ **THE TRAP, AND IT IS THE WHOLE DESIGN QUESTION: THE OBVIOUS FIX DEMOTES THE CHAIN.**
   > *"Anything that lets the run continue past a failure turns gates that must
   > PASS into gates that REPORT. **Whatever runs end to end must still be able
   > to fail the round.**"*
   > ⚑ **SO IT RUNS EVERYTHING AND STILL FAILS.** *`&&` conflates "stop" with
   > "fail"; those are two decisions and this separates them. A faulty link
   > exits this runner non-zero exactly as it exited `&&` — it simply does not
   > take the other thirty links down with it.*

   ⛔ **AND IT RESTORES A DISTINCTION THE REPO BUILT ON PURPOSE AND `&&` ERASED.**
   *`scripts/_base.mjs:78` exports `CANNOT_MEASURE = 2` and `OVER_BUDGET = 3`;
   `&&` collapses both into the same silence as a fault.* **A gate that could not
   look is not a gate that looked and found something, and this says which.**

   ⚑ **THE LIST IS DERIVED FROM `package.json`'s `walk` SCRIPT AND NEVER TYPED.**
   *A count of links in a file is the same stale fact as a route count, and
   `CLAUDE.md` says so at the top.* **`npm run chain -- --count` prints the
   number every document should quote.**

     npm run chain              every link, a verdict each
     npm run chain -- --count   the number, derived                          */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const LINKS = pkg.scripts.walk.split("&&").map((s) => s.trim()).filter(Boolean);
const NAME = (cmd) => (cmd.match(/scripts\/([a-z0-9.\-]+)\.mjs/)?.[1] ?? cmd).replace(/\s+--.*/, "");

if (process.argv.includes("--count")) { console.log(LINKS.length); process.exit(0); }

const ONLY = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
const list = ONLY ? LINKS.filter((l) => NAME(l).includes(ONLY)) : LINKS;

/* ─── ⛔ THE THREE VERDICTS, AND THE EXIT CODE IS THE ONLY EVIDENCE ─────────
   > # ⛔ **THE FIRST VERSION ALSO GREPPED THE OUTPUT FOR THE DOOR'S RATE LIMIT, AND IT CLASSIFIED `walk` — WHOSE ONE FINDING IS "too many routes share one design" — AS "could not measure".**
   > *A fault reported as a blind spot, on the very first full run, because the
   > pattern `/too many/` matched product copy.* **`ROUND-19` §③ committed while
   > building the instrument against it.**
   ⚑ **SO THE HEURISTIC IS GONE AND THE DISTINCTION BELONGS TO THE GATE.**
   *`scripts/_base.mjs:78` already exports `CANNOT_MEASURE = 2` and
   `OVER_BUDGET = 3`, and every gate that knows it could not look already uses
   them —* **driven on the first full run: `edit` exited 2 and was read as blind
   while `profile` exited 1 and was read as faulty.** *A gate that is stopped by
   the door's cap and reports `1` is a gate with a bug in it, and that is a
   finding about the gate rather than something this runner may paper over.*   */
const verdict = (code, out) => {
  if (code === 0) return { kind: "clean", mark: "✓" };
  if (code === 2) return { kind: "could not measure", mark: "—" };
  if (code === 3) return { kind: "ran past its bound", mark: "—" };
  return { kind: "faulty", mark: "⛔" };
};

console.log(`\n  CHAIN — ${list.length} link(s), every one run, a verdict each\n`);

const rows = [];
for (const cmd of list) {
  const started = Date.now();
  const r = spawnSync("sh", ["-c", cmd], { encoding: "utf8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  const v = verdict(r.status ?? 1, out);
  const secs = Math.round((Date.now() - started) / 1000);
  rows.push({ name: NAME(cmd), code: r.status, secs, out, ...v });
  console.log(`    ${v.mark}  ${NAME(cmd).padEnd(14)} ${String(secs).padStart(4)}s  exit ${String(r.status).padStart(2)}  ${v.kind}`);
}

const faulty = rows.filter((r) => r.kind === "faulty");
const blind = rows.filter((r) => r.kind.startsWith("could not") || r.kind.startsWith("ran past"));
const clean = rows.filter((r) => r.kind === "clean");

console.log(`\n  ${clean.length} clean · ${faulty.length} faulty · ${blind.length} could not measure\n`);

for (const r of faulty) {
  const lines = r.out.split("\n").filter((l) => /⛔|finding|✗/.test(l)).slice(0, 4);
  console.log(`  ⛔ ${r.name}`);
  for (const l of lines) console.log(`       ${l.trim().slice(0, 130)}`);
  console.log("");
}
for (const r of blind) console.log(`  — ${r.name} — ${r.kind}. Nothing was measured; this is not a pass.`);
if (blind.length) console.log("");

/* ⛔ AND IT STILL FAILS THE ROUND. *The trap's own sentence.* */
if (faulty.length) process.exit(1);
/* a chain that could not look at part of the product has not cleared it */
if (blind.length) process.exit(2);
console.log("  Every link ran, and every link is clean.\n");
process.exit(0);
