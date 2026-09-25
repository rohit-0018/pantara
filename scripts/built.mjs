/* ─── ROUND 38 · N4 · IS THIS PRODUCT KNOWN TO BUILD, AND IS THAT STILL TRUE ─

   ⛔ **THE ROW'S END: "at any moment, WITHOUT RUNNING ANYTHING FOR TWO MINUTES
   FIRST, a person can tell whether every route in the source — the edge
   middleware with them — has been through a real production build, and whether
   that build is older than the code."**

   ⚑ **SO THIS RUNS NO BUILD.** *It reads what the last one left behind:
   `.next/BUILD_ID` for when, `app-path-routes-manifest.json` for which routes,
   and `middleware-manifest.json` for the edge.* **`npm run ships` is the thing
   that builds, and it stays outside `npm run walk` for that reason** — *driven:
   `grep '"walk"' package.json | grep -c ships` answers 0.*

   ── ⛔ WHAT IT FAILS ON, AND WHY NOT ON STALENESS ──────────────────────────

   *The row's own trap: a build writes `.next/`, another session works in this
   tree, and whatever is added must not make an ordinary edit expensive.*
   ⛔ **A STALE BUILD IS THE NORMAL STATE OF A TREE SOMEBODY IS WORKING IN.**
   *Failing on it would turn every edit red until somebody spent two minutes,
   which is how a gate teaches people to ignore it.* **So staleness is SAID, in
   figures, at the top — and what FAILS is a route in the source that the last
   build did not see while that build is otherwise current.** *That is not
   untidiness; it is a route nobody has ever proved can ship.*

   ⛑ **AND THE FAILURE CLASS THIS EXISTS FOR IS ONE `tsc` CANNOT SEE:** *a
   client chunk reached `node:fs`, Turbopack failed the production build
   outright, and `npm run dev` had been green on it for twenty minutes
   (`src/lib/db/reached.ts`'s own comment).* **A clean typecheck is not a build.**

     npm run built                                                           */
import { existsSync, readFileSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

if (!existsSync(".next/BUILD_ID")) {
  console.log(`\n  ⛔ COULD NOT MEASURE — this tree holds no production build, so nothing here can say`);
  console.log(`  whether it builds. \`npm run ships\` is what makes one.\n`);
  process.exit(2);
}

const built = statSync(".next/BUILD_ID").mtimeMs;
const age = Date.now() - built;
const hours = Math.floor(age / 3_600_000);

/* ⛔ WHAT HAS MOVED SINCE. *The same command the row names, in one place.* */
const newer = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const f = join(d, e);
    const st = statSync(f);
    if (st.isDirectory()) { walk(f); continue; }
    if (st.mtimeMs > built) newer.push(f);
  }
})("src");
for (const d of ["db", "middleware.ts", "instrumentation.ts", "next.config.ts"]) {
  if (!existsSync(d)) continue;
  const st = statSync(d);
  if (st.isDirectory()) { (function w(x) { for (const e of readdirSync(x)) { const f = join(x, e); const s2 = statSync(f); if (s2.isDirectory()) w(f); else if (s2.mtimeMs > built) newer.push(f); } })(d); }
  else if (st.mtimeMs > built) newer.push(d);
}

/* ⛔ EVERY ROUTE IN THE SOURCE, DERIVED — never a list typed here. */
const source = [];
(function walk(d, url) {
  for (const e of readdirSync(d)) {
    const f = join(d, e);
    if (statSync(f).isDirectory()) { walk(f, `${url}/${e}`); continue; }
    if (e === "page.tsx") source.push(`${url || ""}/page`.replace(/^\/+/, "/"));
    if (e === "route.ts") source.push(`${url || ""}/route`.replace(/^\/+/, "/"));
  }
})("src/app", "");

const manifest = JSON.parse(readFileSync(".next/app-path-routes-manifest.json", "utf8"));
const seen = new Set(Object.keys(manifest).map((k) => k.replace(/\/\([^)]*\)/g, "")));
const missing = source.map((r) => r.replace(/\/\([^)]*\)/g, "")).filter((r) => !seen.has(r));

/* ⛔ AND THE EDGE, WHICH IS THE HALF A ROUTE LIST CANNOT SEE. */
const mwSource = existsSync("src/middleware.ts") || existsSync("middleware.ts");
const mwBuilt = existsSync(".next/server/middleware-manifest.json")
  && Object.keys(JSON.parse(readFileSync(".next/server/middleware-manifest.json", "utf8")).middleware ?? {}).length > 0;

const stale = newer.length > 0;
const findings = [];
/* ⛔ A ROUTE THE BUILD NEVER SAW, ON A BUILD THAT IS OTHERWISE CURRENT. */
if (missing.length && !stale)
  findings.push(`⛔ ${missing.length} route(s) are in the source and were not in the last build: ${missing.slice(0, 4).join(" · ")} — nobody has proved these can ship`);
if (mwSource && !mwBuilt)
  findings.push("⛔ there is an edge middleware in the source and the last build recorded none — the edge cannot load `node:` modules, and that failure appears at BUILD and never in dev");

console.log(`\n  BUILT — read off the last build, not made by running one\n`);
console.log(`    ·  the build is ${hours < 1 ? "under an hour" : `${hours} hour${hours === 1 ? "" : "s"}`} old · ${Object.keys(manifest).length} routes · edge middleware ${mwBuilt ? "recorded" : "ABSENT"}`);
console.log(`    ${stale ? "⚑" : "✓"}  ${stale ? `${newer.length} source file(s) have changed since — this build does NOT describe the code` : "no source file is newer than it — this build describes the code"}`);
console.log(`    ${missing.length ? (stale ? "⚑" : "✗") : "✓"}  ${missing.length ? `${missing.length} route(s) not in that build` : "every route in the source was in that build"}`);
console.log(`    ${mwSource && !mwBuilt ? "✗" : "✓"}  the edge middleware ${mwSource ? (mwBuilt ? "went through it" : "did NOT") : "does not exist"}\n`);
if (stale) console.log(`    ⚑ STALENESS IS NOT A FAILURE HERE — it is the normal state of a tree somebody is working in.\n      \`npm run ships\` makes a build; this only ever reads one.\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
process.exit(0);
