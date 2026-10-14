/* ─── ROUND 31 · P5 · WHEN IT BREAKS, SOMEBODY KNOWS ────────────────────────

   ⛔ **THE ROW'S END, BOTH HALVES:** *"A failure that reaches a member in
   production is recorded somewhere a person will actually look, with enough to
   say what broke and for whom. And one request answers three things: the
   product is up, its store is reachable, and its migrations are at the version
   this build expects."*

   ⚑ **DRIVEN AGAINST A PRODUCTION BUILD ON ITS OWN STORE**, *because
   `onRequestError` is a production path and `throw-probe` is the route round 30
   built to make a real throw reachable.*

     npm run alarm                                                          */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as probe } from "node:net";

const free = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const findings = [];
const kids = [];
const tmps = [];
const done = (c) => { for (const k of kids) { try { k.kill("SIGTERM"); } catch {} } for (const d of tmps) { try { rmSync(d, { recursive: true, force: true }); } catch {} } process.exit(c); };

if (!existsSync(".next/BUILD_ID")) { console.log("\n  ⛔ COULD NOT MEASURE — no production build.\n"); done(2); }

const DIR = mkdtempSync(join(tmpdir(), "pantara-alarm-")); tmps.push(DIR);
const PORT = await free();
const srv = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, PANTARA_DB_DIR: DIR, NODE_ENV: "production" },
  stdio: ["ignore", "pipe", "pipe"],
});
kids.push(srv);
let log = ""; srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
let up = false;
for (let i = 0; i < 60 && !up; i++) {
  await new Promise((r) => setTimeout(r, 2000));
  if (i % 10 === 9) console.log(`  … alarm — waiting for the product (${(i + 1) * 2}s)`);
  up = await fetch(`http://127.0.0.1:${PORT}/welcome`, { signal: AbortSignal.timeout(8000) }).then(() => true).catch(() => false);
}
if (!up) { console.log("\n  ⛔ COULD NOT MEASURE — the product never came up.\n"); done(2); }
const BASE = `http://127.0.0.1:${PORT}`;

/* ─── ① THE ONE REQUEST, AND ITS THREE ANSWERS ────────────────────────────── */
const hr = await fetch(`${BASE}/api/health`);
const h = await hr.json().catch(() => ({}));
const answersThree = hr.status === 200 && h.up === true && h.store === true && h.schema === true;
if (hr.status !== 200) findings.push(`⛔ the status route answers ${hr.status} on a healthy product`);
if (h.store !== true) findings.push("⛔ the status route does not say whether the store is reachable");
if (h.schema !== true) findings.push(`⛔ the status route does not say the migrations are at the version this build expects — ${JSON.stringify(h.migrations)}`);

/* ⛔ AND IT IS PUBLIC. *A status endpoint behind a session cannot be polled by
   the thing that restarts the product.* */
const cookieless = hr.headers.get("location");
if (cookieless) findings.push(`⛔ the status route redirects a caller with no cookie to ${cookieless}`);

/* ─── ② ⛔ A REAL THROW, AND SOMEBODY KNOWS ───────────────────────────────── */
const before = await fetch(`${BASE}/api/health`).then((r) => r.json()).catch(() => ({}));
void before;
const threw = await fetch(`${BASE}/throw-probe?go=1`).then((r) => r.status).catch(() => 0);
await new Promise((r) => setTimeout(r, 2500));

/* the fault reaches the STORE, which is the row's "somewhere a person will
   actually look" — `globalThis` describes one instance and this product is
   force-dynamic almost everywhere. */
/* ⛔ AND THE TABLE, NOT THE LOG LINE. *The row is explicit that `console.error`
   into a log nobody opens is the state we are already in — so a gate that
   asserts only the log line is passing on the half the row calls insufficient.*
   **`globalThis` describes one instance; the store is the one thing every
   instance shares.** ⚑ *Read in-process on the gate's own copy of the folder,
   because the product holds it while it is up — so the server is stopped
   first.* */
for (const k of kids.splice(0)) { try { k.kill("SIGTERM"); } catch {} }
await new Promise((r) => setTimeout(r, 3500));
let row = null;
try {
  process.env.PANTARA_DB_DIR = DIR;
  await import("./_ts.mjs");
  const { sql, ready } = await import("../src/lib/db/pg.ts");
  if (typeof ready === "function") await ready();
  const rows = await sql(`select route, phase, says, digest from faults order by at desc limit 1`);
  row = rows[0] ?? null;
} catch (e) { findings.push(`⛔ the faults table could not be read — ${e?.message ?? e}`); }
if (!row) findings.push("⛔ a real throw reached a member and NO ROW was written — a log line is the state this row exists to end");
else {
  if (!String(row.route).includes("throw-probe")) findings.push(`⛔ the fault row does not say where: route ${JSON.stringify(row.route)}`);
  if (!row.digest) findings.push("⛔ the fault row carries no digest — that is the only thing tying it to what the member saw on `error.tsx`");
  if (!String(row.says).length) findings.push("⛔ the fault row says nothing about what broke");
}

const logged = /\[pantara\] fault on/.test(log);
if (!logged) findings.push(`⛔ a real throw reached a member and nothing recorded it — the product answered ${threw} and said nothing`);

const line = (log.match(/\[pantara\] fault on [^\n]*/) ?? [])[0] ?? "";
const namesRoute = /throw-probe/.test(line);
const namesWhat = line.length > 40;
if (logged && !namesRoute) findings.push(`⛔ the fault does not say WHERE it happened — “${line.slice(0, 90)}”`);
if (logged && !namesWhat) findings.push(`⛔ the fault does not say WHAT broke — “${line}”`);

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  ALARM — a failure that reaches a member, and one request that says if it will\n`);
console.log(`    ${t(answersThree)}  ⛔ one request answers three things — up ${t(h.up)} · store ${t(h.store)} · schema ${t(h.schema)}`);
console.log(`       ${h.migrations ? `${h.migrations.applied} of ${h.migrations.expected} migrations applied` : "no migration answer"}`);
console.log(`    ${t(!cookieless)}  ⛔ and it answers a caller with no cookie`);
console.log(`    ${t(!!row && !!row.digest)}  ⛔ and it is a ROW in the store, not only a log line — ${row ? `${row.route} · digest ${row.digest}` : "no row"}`);
console.log(`    ${t(logged && namesRoute && namesWhat)}  ⛔ a real throw is recorded with what broke and where`);
console.log(`       ${line ? `“${line.slice(0, 96)}”` : "nothing was recorded"}\n`);
console.log(`    ⚑ \`PANTARA_ERRORS_URL\` sends the same row anywhere he wants it. Unset, the row in`);
console.log(`      the store IS the mechanism — nothing here signs up for anything.\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); done(1); }
console.log("  When it breaks for a member, somebody knows.\n");
done(0);
