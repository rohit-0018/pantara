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

/* ─── ① THE DATABASE IS WHERE A PRODUCTION INSTALL LOOKS ──────────────────

   ⛔ **ROUND 31 · P6 · THE NAME IS DERIVED FROM WHAT THE SPINE IMPORTS, NEVER
   TYPED.** *It read `const DB = "@electric-sql/pglite"` — correct in round 25,
   when the fault was that the deployed install contained no database at all,
   and **the opposite of correct once the store is not a folder in the
   deployment**.*
   > # ⛔ **AND THE ROW REFUSED THE TEMPTING VERSION OF THIS FOR A REASON WORTH KEEPING.**
   > *"`ships` asserts the store the product actually uses" is an acceptance that
   > cannot fail before `P1` lands, because the store it actually used WAS
   > PGlite in `dependencies` — exactly what the gate already asserted.*
   > **A check that passes without being changed has not been changed.**
   ⚑ **SO IT READS `src/lib/db/pg.ts` AND TAKES WHATEVER THAT FILE IMPORTS BY
   NAME.** *That file is the one the architecture record calls the whole
   database layer — "moving from PGlite to Neon, or from Neon to RDS, is one
   file" — so the day it imports a different driver, this assertion follows it
   without an edit.* ⛑ *If it ever imports NOTHING by name, the spine talks over
   a wire and needs no package: that is stated rather than passed silently.* */
const SPINE = "src/lib/db/pg.ts";
const spineSrc = readFileSync(SPINE, "utf8");
const DRIVERS = [...new Set([...spineSrc.matchAll(/^\s*import\s+(?!type\b)[^;]*?from\s+["']([^"'./][^"']*)["']/gm)]
  .map((m) => (m[1].startsWith("@") ? m[1].split("/").slice(0, 2).join("/") : m[1].split("/")[0]))
  .filter((n) => !n.startsWith("node:")))];

if (!DRIVERS.length) {
  console.log(`  ⚑ ${SPINE} imports no package by name — the spine reaches its store over a wire,`);
  console.log(`    so there is no runtime driver for a production install to be missing.\n`);
}
for (const DB of DRIVERS) {
  if (!pkg.dependencies?.[DB]) findings.push(`${SPINE} imports ${DB} and it is not in dependencies — a production install would not have it`);
  if (pkg.devDependencies?.[DB]) findings.push(`${DB} is in devDependencies as well — one home, not two`);
  if (!lock.packages?.[""]?.dependencies?.[DB]) findings.push(`${DB} is in package.json's dependencies and NOT in the lock file's — run npm install`);
  if (lock.packages?.[`node_modules/${DB}`]?.dev) findings.push(`${DB} is still marked dev in the lock file, so --omit=dev would drop it`);
}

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
/* ─── ⛔ ROUND 38 · N4 · AND IT SAYS WHICH BUILD IT IS CERTIFYING ───────────

   > # ⛔ **DRIVEN 2026-09-25: THIS GATE PASSED GREEN ON A BUILD ELEVEN HOURS OLD, CONTAINING NONE OF THAT DAY'S WORK.**
   > *It runs `next start` and never `next build` — which is the right division,
   > because a gate that rebuilds makes an ordinary edit expensive and another
   > session works in this tree. **What was wrong is that it said nothing about
   > the age of what it was starting**, so three true claims read as claims about
   > the code in front of you.*

   ⚑ **STALENESS IS NOT A FAILURE HERE EITHER** — *it is the normal state of a
   working tree, and `npm run built` says so at any moment for nothing.* **But a
   certificate has to name what it certifies.**                              */
{
  const built = statSync(".next/BUILD_ID").mtimeMs;
  let newer = 0;
  (function walk(d) {
    for (const e of readdirSync(d)) {
      const f = join(d, e);
      const st = statSync(f);
      if (st.isDirectory()) walk(f); else if (st.mtimeMs > built) newer++;
    }
  })("src");
  const hrs = Math.floor((Date.now() - built) / 3_600_000);
  console.log(`\n  ⚑ THE BUILD BEING STARTED IS ${hrs < 1 ? "under an hour" : `${hrs} hour${hrs === 1 ? "" : "s"}`} OLD`
    + (newer ? ` AND ${newer} SOURCE FILE(S) HAVE CHANGED SINCE — what follows is about THAT build, not about the code in front of you.` : " and no source file is newer than it."));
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
    /* ⛔ ROUND 31 · P6 · IT HAS A SESSION NOW, AND NOT HAVING ONE IS THE SAME
       FAULT `BRIEF-32` `P1` FOUND SEVENTY-EIGHT TIMES ON THE FRONT DOOR.
       *`/brick/[code]` is private. `lib/public.ts` landed on 2026-09-23 and this
       gate has been fetching that route COOKIELESS ever since — the middleware
       turns it round to `/welcome`, the page never renders, and the gate
       reported "the built product did not render it" about a product that
       renders it perfectly.*
       ⛔ **THE ROW SAID SO IN ITS OWN WORDS: "the gate now asserts a fault as if
       it were the fix."** *Round 25's rule, for the fourth time: a gate that
       does not join a real account is asserting facts about scenery.* */
    const ctx = await browser.newContext();
    if (!SELFTEST) {
      /* joined against the BUILT PRODUCT itself, so this gate depends on no other
         server being up — its header says it runs with the dev server up or down. */
      const h = `ships${Date.now().toString(36)}`;
      await ctx.request.post(`${AT}/api/join`, {
        headers: { "x-forwarded-for": "10.93.1.1" },
        data: { handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
                kind: "person", picked: ["SC"], capital: "none",
                consent: { record: "public", card: "private", contact: "members" } },
      }).catch(() => null);
    }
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
console.log(`    ${DRIVERS.every((d) => pkg.dependencies?.[d]) ? "✓" : "✗"}  ${DRIVERS.length ? `${DRIVERS.join(", ")} — what \`${SPINE}\` imports — ${DRIVERS.length === 1 ? "is a dependency" : "are dependencies"}, and the lock file agrees` : `${SPINE} imports no package by name: the spine reaches its store over a wire`}`);
console.log(`    ${findings.some((f) => /devDependency/.test(f)) ? "✗" : "✓"}  nothing under src/ imports a package a production install would not have`);
console.log(`    ${read ? "✓" : "✗"}  it rendered ${onlyInDb}, which exists only in the database`);

/* ⛔ ROUND 31 · P6 · AND THE REPORT SAYS WHICH CLAIM IT DID NOT PROVE. *The row:
   "its own report states plainly which of its claims it proved and which one
   only he can — so nobody reads a green tick as permission to deploy." The
   refusal was in this file's HEADER, where nobody reading the output sees it.* */
console.log(`\n    ⛔ WHAT THIS GATE CANNOT PROVE, AND IT IS THE FOURTH CLAIM:`);
console.log(`       whether the HOST installs what the lock file says. That is confirmed on his`);
console.log(`       first deploy and nowhere else — a green here is three claims, never four,`);
console.log(`       and never permission to deploy.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The mode that ships has a database, and if it ever does not, the product says so.\n");
process.exit(0);
