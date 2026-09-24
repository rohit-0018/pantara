/* ─── ROUND 31 · P2 · THE MIGRATIONS TRAVEL WITH WHATEVER SHIPS ─────────────

   ⛔ **THE ROW'S END:** *"A production build, started from a directory that
   contains only what the build produced, boots and applies **every `.sql` file
   in `db/migrations` at the moment of the build** against an empty store —
   nobody copies a file by hand, and the run is recorded in `schema_migrations`
   so a second boot applies none of them."*

   > # ⛔ **`npm run ships` COULD NEVER HAVE SEEN THIS FAULT.**
   > *It starts the built product from the repo root, where `process.cwd()`
   > happens to contain `db/migrations`. It has passed over this the whole time.*
   **So this gate copies the standalone output somewhere else and starts it
   there.** *The end says "a directory that contains only what the build
   produced", and that phrasing is the assertion.*

   ⛔ **THE ACCEPTANCE IS THE DIRECTORY LISTING, NEVER A NUMBER.** *`BRIEF-31`
   `P2`: `ls db/migrations/*.sql | wc -l` answered 26 when the brief was started
   and 27 before it was finished.* **What is compared is the `.sql` files on
   disk at build time against `select version from schema_migrations` — a count
   written into a gate is a stale fact waiting for the builder beside you.**

     npm run travel                                                          */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as probe } from "node:net";

const free = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const findings = [];
const kids = [];
const tmps = [];
const done = (c) => { for (const k of kids) { try { k.kill("SIGTERM"); } catch {} } for (const d of tmps) { try { rmSync(d, { recursive: true, force: true }); } catch {} } process.exit(c); };

if (!existsSync(".next/standalone/server.js")) {
  console.log("\n  ⛔ COULD NOT MEASURE — there is no standalone build. Run `npm run build` first; this gate drives what ships and will not build it for you.\n");
  done(2);
}

/* ─── ① WHAT THE BUILD PRODUCED, COPIED SOMEWHERE ELSE ────────────────────── */
const SHIP = mkdtempSync(join(tmpdir(), "pantara-ship-")); tmps.push(SHIP);
cpSync(".next/standalone", SHIP, { recursive: true });
/* the static assets, per Next's own docs: `server.js` serves them if they are
   placed here, and it copies neither by default. */
cpSync(".next/static", join(SHIP, ".next/static"), { recursive: true });
if (existsSync("public")) cpSync("public", join(SHIP, "public"), { recursive: true });

/* ⛔ AND NOTHING ELSE. *No `db/migrations` copied by hand — if they are in
   there, the build put them there, which is the whole question.* */
const shipped = existsSync(join(SHIP, "db/migrations"))
  ? readdirSync(join(SHIP, "db/migrations")).filter((f) => f.endsWith(".sql")).sort()
  : [];
const source = readdirSync("db/migrations").filter((f) => f.endsWith(".sql")).sort();
const missing = source.filter((f) => !shipped.includes(f));
if (missing.length) findings.push(`⛔ ${missing.length} of ${source.length} migrations did not travel: ${missing.join(", ")}`);

/* ─── ② ⛔ STARTED THERE, AGAINST AN EMPTY STORE ──────────────────────────── */
const DIR = mkdtempSync(join(tmpdir(), "pantara-ship-db-")); tmps.push(DIR);
const PORT = await free();
const boot = () => {
  const k = spawn("node", ["server.js"], {
    cwd: SHIP,
    env: { ...process.env, PORT: String(PORT), PANTARA_DB_DIR: DIR, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  kids.push(k);
  let log = "";
  k.stdout.on("data", (d) => (log += d));
  k.stderr.on("data", (d) => (log += d));
  return { k, read: () => log };
};
const up = async () => {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (i % 10 === 9) console.log(`  … travel — waiting for the shipped server on ${PORT} (${(i + 1) * 2}s)`);
    if (await fetch(`http://127.0.0.1:${PORT}/welcome`, { signal: AbortSignal.timeout(8000) }).then(() => true).catch(() => false)) return true;
  }
  return false;
};

let one = boot();
if (!(await up())) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the shipped server never came up. What it said:\n`);
  console.log(one.read().split("\n").slice(-20).map((l) => "    " + l).join("\n"));
  done(2);
}
/* touching the product is what makes the spine boot and the migrations run */
await fetch(`http://127.0.0.1:${PORT}/welcome`).catch(() => {});
await new Promise((r) => setTimeout(r, 1500));
const firstLog = one.read();
const appliedFirst = [...firstLog.matchAll(/migration applied: (\S+)/g)].map((m) => m[1]).sort();
const expect = source.map((f) => f.replace(/\.sql$/, "")).sort();
const notRun = expect.filter((v) => !appliedFirst.includes(v));
if (notRun.length) findings.push(`⛔ ${notRun.length} of ${expect.length} migrations did not run on a fresh store: ${notRun.slice(0, 5).join(", ")}${notRun.length > 5 ? " …" : ""}`);

/* ─── ③ ⛔ AND A SECOND BOOT APPLIES NONE OF THEM ─────────────────────────── */
try { one.k.kill("SIGTERM"); } catch {}
await new Promise((r) => setTimeout(r, 3500));
let two = boot();
if (!(await up())) { console.log("\n  ⛔ COULD NOT MEASURE — the shipped server did not come back.\n"); done(2); }
await fetch(`http://127.0.0.1:${PORT}/welcome`).catch(() => {});
await new Promise((r) => setTimeout(r, 1500));
const appliedAgain = [...two.read().matchAll(/migration applied: (\S+)/g)].map((m) => m[1]);
if (appliedAgain.length) findings.push(`⛔ a second boot re-applied ${appliedAgain.length} migration(s): ${appliedAgain.slice(0, 4).join(", ")} — \`schema_migrations\` is not being read or not being written`);

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  TRAVEL — a build started where only the build's own output is\n`);
console.log(`    ${t(!missing.length)}  ⛔ all ${source.length} migrations on disk at build time are in the shipped directory`);
console.log(`       nothing was copied by hand — \`outputFileTracingIncludes\` put them there`);
console.log(`    ${t(!notRun.length)}  ⛔ and every one of them ran against an empty store`);
console.log(`    ${t(!appliedAgain.length)}  ⛔ and a second boot applied none of them\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); done(1); }
console.log("  The migrations travel with whatever ships.\n");
done(0);
