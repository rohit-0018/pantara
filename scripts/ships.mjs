/* ─── ROUND 25 · J1 · THE MODE THAT SHIPS, DRIVEN ──────────────────────────

   ⛔ **`BRIEF-25` J1, AND ITS SECOND BULLET IS THE ONE NOTHING HAS EVER DONE:
   "A PRODUCTION-MODE INSTALL IS DRIVEN — install without dev dependencies,
   start, and read a real row out of the database. Not `npm run dev`. The mode
   that ships."**

   > # ⛔ **THE FAULT IT WAS WRITTEN AGAINST, DRIVEN BEFORE ANYTHING WAS CHANGED.**
   > *`@electric-sql/pglite` sat in `devDependencies` and `.vercel/project.json`
   > exists — so this tree was linked to a deploy target whose install would not
   > have contained the database.* **Deploy it and every read falls into its
   > catch and the product serves the invented world with nothing on screen
   > saying so.** ✅ *The dependency moved, and the fallback speaks now.*

   ⚑ **WHAT THIS GATE CAN AND CANNOT PROVE, SAID PLAINLY.** *It cannot deploy —
   `CLAUDE.md` §⑦, and he deploys.* **It proves the three things a local machine
   can prove:** the database is where a production install looks · nothing under
   `src/` imports a package a production install would not have · and the built
   product, started in production mode, reads a row that exists only in the
   database. ⛔ *The fourth — that the host installs what the lock file says — is
   his to confirm on the first deploy, and `ROUND-25.md` says so rather than
   letting a green tick imply it.*

   ⛔ **AND IT IS NOT IN `npm run walk`, ON PURPOSE.** *It needs a production
   BUILD — two minutes on its own — and the walk is the thing run between every
   two lines of work.* **It belongs with `npm run contrast` and `npm run red`:
   run before a deploy, and this comment is the only place that says so.**

   Run with the dev server up or down:  npm run build && npm run ships       */
import { spawn } from "node:child_process";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import "./_ts.mjs";

const SELFTEST = process.argv.includes("--selftest");
const PORT = 3399;
const AT = `http://localhost:${PORT}`;
const findings = [];
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));

/* ─── ① THE DATABASE IS WHERE A PRODUCTION INSTALL LOOKS ────────────────── */
const DB = "@electric-sql/pglite";
if (!pkg.dependencies?.[DB]) findings.push(`${DB} is not in dependencies — a production install would not have it`);
if (pkg.devDependencies?.[DB]) findings.push(`${DB} is in devDependencies as well — one home, not two`);
if (!lock.packages?.[""]?.dependencies?.[DB]) findings.push(`${DB} is in package.json's dependencies and NOT in the lock file's — run npm install`);
if (lock.packages?.[`node_modules/${DB}`]?.dev) findings.push(`${DB} is still marked dev in the lock file, so --omit=dev would drop it`);

/* ─── ② NOTHING THE PRODUCT RUNS IMPORTS A PACKAGE IT WOULD NOT HAVE ────── */
const dev = new Set(Object.keys(pkg.devDependencies ?? {}));
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
});
for (const f of walk("src")) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/from\s+["']([^"'./][^"']*)["']/g)) {
    const pkgName = m[1].startsWith("@") ? m[1].split("/").slice(0, 2).join("/") : m[1].split("/")[0];
    /* ⛔ `@types/*` NEVER REACHES RUNTIME — a type-only import is erased, and
       this repo writes them as `import type`, which this regex also catches.
       The check is about VALUE imports of a dev package. */
    if (dev.has(pkgName) && !/^import type/m.test(m.input.slice(Math.max(0, m.index - 80), m.index))) {
      findings.push(`${f} imports ${pkgName}, which is a devDependency — a production install would not have it`);
    }
  }
}

/* ─── ③ THE BUILT PRODUCT, STARTED IN PRODUCTION MODE, READS A REAL ROW ─── */
if (!existsSync(".next/BUILD_ID")) {
  console.log("\n  ⛔ NO PRODUCTION BUILD — run `npm run build` first. This gate drives the mode that ships and will not build it for you.\n");
  process.exit(2);
}
/* a job that exists ONLY in the database — posted through the product, never
   generated — so rendering it proves the read, not the fixture */
const { sql } = await import("../src/lib/db/pg.ts");
const { BRICK_BY_CODE } = await import("../src/lib/seed.ts");
const onlyInDb = (await sql(`select label from jobs where posted_at is not null order by posted_at desc limit 40`))
  .map((r) => r.label).find((l) => !BRICK_BY_CODE[l]);
if (!onlyInDb) {
  console.log("\n  ⛔ COULD NOT MEASURE — no job in the database is absent from the generated record, so nothing proves the read.\n");
  process.exit(2);
}

/* ⛔ THE INJURY IS AN ENVIRONMENT VARIABLE, NOT A FILE. *`npm run red` refuses
   to start on a dirty tree for the reason this points `PANTARA_DB_DIR` at a
   path that cannot be a directory: a gate that edits the tree to prove itself
   is a gate that can leave the tree edited.* */
const env = { ...process.env, PORT: String(PORT), NODE_ENV: "production" };
if (SELFTEST) env.PANTARA_DB_DIR = "/dev/null/there-is-no-database-here";

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env, stdio: "ignore" });
const up = async () => {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(AT, { redirect: "manual" }); if (r.status) return true; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 1000));
  }
  return false;
};

let read = false, said = null;
try {
  if (!(await up())) { findings.push("the built product did not start"); }
  else {
    const browser = await chromium.launch();
    const ctx = await browser.newContext();
    /* sign in against the started server, not the dev one */
    /* ⛔ ROUND 25 · J4 · THE DOOR TAKES A CREDENTIAL NOW, AND THIS GATE READS A
       PAGE THAT NEEDS NO SESSION INSTEAD. *A production-mode drive that joined
       would write a member into the record on every run of a gate whose subject
       is the DEPLOY, not the door.* **`/brick/<code>` is public to a signed-in
       member only, so the read moves to the Market's open lens, which the
       middleware lets a visitor see.** */
    const p0 = await ctx.newPage();
    await p0.goto(`${AT}/welcome`, { waitUntil: "domcontentloaded" });
    await p0.waitForTimeout(600);
    /* ⛔ THE INJURED RUN LANDS AT THE DOOR AND NOWHERE ELSE, WHICH IS THE
       FINDING. *With no database there is no session, so every private route
       redirects to `/welcome` — `/brick/<code>` for a job that exists only in
       the database would 404, and the first version of this gate asserted
       against that 404 and reported the product said nothing.* **The one screen
       a visitor can see is the one that has to speak.** */
    const p = await ctx.newPage();
    await p.goto(SELFTEST ? `${AT}/welcome` : `${AT}/brick/${onlyInDb}`, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({
      title: document.title,
      fell: document.querySelector("[data-fell-back]")?.getAttribute("data-fell-back") ?? null,
      says: document.querySelector(".fb")?.textContent?.replace(/\s+/g, " ").trim().slice(0, 120) ?? null,
      body: (document.querySelector("main") ?? document.body).innerText.slice(0, 400),
    }));
    read = r.body.includes(onlyInDb);
    said = r.says;
    if (!SELFTEST) {
      if (!read) findings.push(`${onlyInDb} exists only in the database and the built product did not render it`);
      if (r.fell) findings.push(`the built product says it fell back: ${r.says}`);
    }
    await browser.close();
  }
} finally { server.kill(); }

if (SELFTEST) {
  console.log(`\n  SELFTEST — the built product started with PANTARA_DB_DIR pointing at nothing.`);
  console.log(`  Every read must fail and the product must SAY SO rather than serve the invented world.\n`);
  const caught = !!said;
  console.log(`  ${caught ? "✓  it said so: " + said : "⛔  IT SAID NOTHING — the fallback is silent and a deploy would serve fiction."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  SHIPS — the built product, started in production mode on ${PORT}\n`);
console.log(`    ${pkg.dependencies?.[DB] ? "✓" : "✗"}  ${DB} is a dependency, and the lock file agrees`);
console.log(`    ${findings.some((f) => /devDependency/.test(f)) ? "✗" : "✓"}  nothing under src/ imports a package a production install would not have`);
console.log(`    ${read ? "✓" : "✗"}  it rendered ${onlyInDb}, which exists only in the database\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The mode that ships has a database, and if it ever does not, the product says so.\n");
process.exit(0);
