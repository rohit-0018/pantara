/* ─── ROUND 31 · P4 · THE DATA CAN BE PUT BACK ──────────────────────────────

   ⛔ **THE ROW'S END:** *"A copy of the store can be taken while the product is
   running, and that copy can be opened into a fresh empty store and served —
   with every member, credential, session, invite, job and settlement where it
   was. Driven once, end to end, on this machine, before any member is let in."*

   > # ⛔ **WHAT WAS TRUE BEFORE THIS: NOTHING. DRIVEN, NOT TAKEN FROM THE BRIEF.**
   > *`grep -rlniE "pg_dump|dumpDataDir|snapshot|backup" scripts src` returned
   > five files and **every one was a false positive** — a drawing component, the
   > two fixture modules and two comments. No dump, no export, no schedule,
   > nowhere.* ⛔ **And `pg_dump` is not on this machine: `command -v pg_dump`
   > exits 1.**

   ⛔ **AND THE LOSS MODE IS AN ARTEFACT ON DISK, NOT A WORRY.** *`pg.ts` catches
   `SIGTERM`, `SIGINT` and `SIGHUP`, and cannot catch `SIGKILL`, an OOM kill or a
   host that goes away.* **Driven today: `.data/pantara` is 61M live and
   `.data/pantara-corrupt-*` is 39M of real Postgres that one ordinary `pkill`
   made unopenable, still sitting beside it.** *Beta moves real money; a
   settlement ledger with no way back is the one fault that cannot be
   apologised for.*

   ⚑ **THE COPY IS TAKEN WITH WHAT THE TREE ALREADY HAS** — *`dumpDataDir()`, and
   `loadDataDir` to open it. **Where a copy LIVES and who pays for it is his:**
   this gate proves the mechanism and the ledger names what he has to decide.*

   ⛔ **AND A RESTORE PROVED AGAINST AN EMPTY DATABASE PROVES NOTHING.** *So the
   copy is taken from a store a real journey put rows into — joined through the
   real door — and the proof is reading those rows back THROUGH THE PRODUCT,
   never an exit code.*

     npm run putback                                                        */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer as probe } from "node:net";

const free = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const findings = [];
const kids = [];
const tmps = [];
const done = (c) => { for (const k of kids) { try { k.kill("SIGTERM"); } catch {} } for (const d of tmps) { try { rmSync(d, { recursive: true, force: true }); } catch {} } process.exit(c); };

if (!existsSync(".next/BUILD_ID")) {
  console.log("\n  ⛔ COULD NOT MEASURE — no production build. `npm run build` first.\n");
  done(2);
}

const LIVE = mkdtempSync(join(tmpdir(), "pantara-live-")); tmps.push(LIVE);
const BACK = mkdtempSync(join(tmpdir(), "pantara-back-")); tmps.push(BACK);
const COPY = join(mkdtempSync(join(tmpdir(), "pantara-copy-")), "store.tgz");
tmps.push(join(COPY, ".."));

const STORE = await free();
const startStore = (dir, extra = []) => {
  const k = spawn("node", ["scripts/store.mjs", "--port", String(STORE), "--dir", dir, ...extra], { stdio: ["ignore", "pipe", "pipe"] });
  kids.push(k); return k;
};
const storeUp = async () => {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    if (await fetch(`http://127.0.0.1:${STORE}/ping`, { method: "POST", body: "{}" }).then(() => true).catch(() => false)) return true;
  }
  return false;
};

/* ─── ① A STORE WITH ROWS A REAL JOURNEY PUT THERE ────────────────────────── */
let store = startStore(LIVE);
if (!(await storeUp())) { console.log("\n  ⛔ COULD NOT MEASURE — the store never came up.\n"); done(2); }

const APP = await free();
const serve = () => {
  const k = spawn("npx", ["next", "start", "-p", String(APP)], {
    env: { ...process.env, PANTARA_DATABASE_URL: `http://127.0.0.1:${STORE}`, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  kids.push(k); return k;
};
const appUp = async () => {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (i % 10 === 9) console.log(`  … putback — waiting for the product (${(i + 1) * 2}s)`);
    if (await fetch(`http://127.0.0.1:${APP}/welcome`, { signal: AbortSignal.timeout(8000) }).then(() => true).catch(() => false)) return true;
  }
  return false;
};
let app = serve();
if (!(await appUp())) { console.log("\n  ⛔ COULD NOT MEASURE — the product never came up.\n"); done(2); }

const h = `back${Date.now().toString(36)}`;
const joined = await fetch(`http://127.0.0.1:${APP}/api/join`, {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.94.1.1" },
  body: JSON.stringify({ handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
    kind: "person", picked: ["SC"], capital: "none", consent: { record: "public", card: "private", contact: "members" } }),
});
if (joined.status !== 200) { console.log(`\n  ⛔ COULD NOT MEASURE — the door refused the join: ${joined.status}\n`); done(2); }

/* what the store holds before the copy — read through the store, by table */
const count = async (t) => {
  const r = await fetch(`http://127.0.0.1:${STORE}/q`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: `select count(*)::int as n from ${t}` }),
  }).then((x) => x.json()).catch(() => null);
  return Number(r?.rows?.[0]?.n ?? -1);
};
const TABLES = ["members", "credentials", "sessions", "invites", "jobs", "settlements"];
const before = {};
for (const t of TABLES) before[t] = await count(t);

/* ─── ② ⛔ THE COPY, TAKEN WHILE IT IS RUNNING ────────────────────────────── */
const res = await fetch(`http://127.0.0.1:${STORE}/copy`, { method: "POST", body: "{}" });
const bytes = Buffer.from(await res.arrayBuffer());
writeFileSync(COPY, bytes);
const tookIt = res.status === 200 && bytes.length > 1024;
if (!tookIt) findings.push(`⛔ no copy could be taken while the product was running — ${res.status}, ${bytes.length} bytes`);
/* and the product is still serving, which is what "while running" means */
const stillUp = await fetch(`http://127.0.0.1:${APP}/welcome`).then((r) => r.ok).catch(() => false);
if (!stillUp) findings.push("⛔ taking a copy took the product down");

/* ─── ③ ⛔ OPENED INTO A FRESH EMPTY STORE, AND SERVED ────────────────────── */
for (const k of kids.splice(0)) { try { k.kill("SIGTERM"); } catch {} }
await new Promise((r) => setTimeout(r, 3500));
store = startStore(BACK, ["--load", COPY]);
if (!(await storeUp())) { console.log("\n  ⛔ COULD NOT MEASURE — the restored store never came up.\n"); done(2); }

const after = {};
for (const t of TABLES) after[t] = await count(t);
const lost = TABLES.filter((t) => after[t] !== before[t]);
if (lost.length) findings.push(`⛔ the restored store does not match: ${lost.map((t) => `${t} ${before[t]} → ${after[t]}`).join(", ")}`);

/* ⛔ AND A TABLE THAT MATCHED AT ZERO PROVED NOTHING, WHICH THE ROW SAYS IN ITS
   OWN WORDS: "a restore proved against an empty database proves nothing".
   *A ✓ over `jobs 0 · settlements 0` is a tick on two tables that were never
   tested — the blind-tick pattern this build has paid for repeatedly.* **So the
   gate REQUIRES rows in the tables a join actually fills, and NAMES the ones it
   could not test rather than counting them as passed.** */
const FILLED_BY_JOINING = ["members", "credentials", "sessions"];
const hollow = FILLED_BY_JOINING.filter((t) => before[t] < 1);
if (hollow.length) findings.push(`⛔ the copy was taken from a store with no rows in ${hollow.join(", ")} — a restore proved against an empty database proves nothing`);
const untested = TABLES.filter((t) => before[t] === 0);

/* ⛔ AND READ BACK THROUGH THE PRODUCT, NOT THROUGH A COUNT. *The row: the proof
   is reading them back.* */
app = serve();
const servedAgain = await appUp();
let signedIn = false;
if (servedAgain) {
  const r = await fetch(`http://127.0.0.1:${APP}/api/signin`, {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, redirect: "manual",
    body: new URLSearchParams({ email: `${h}@pantara.test`, password: "a gate drives the product", to: "/" }),
  });
  signedIn = (r.headers.get("set-cookie") ?? "").includes("pantara.session=");
}
if (!servedAgain) findings.push("⛔ the product could not be served from the restored store");
else if (!signedIn) findings.push("⛔ the member who joined before the copy cannot sign in after the restore — their credential did not come back");

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  PUTBACK — a copy taken while running, and opened into a fresh store\n`);
console.log(`    ${t(tookIt && stillUp)}  ⛔ a copy is taken while the product is serving — ${(bytes.length / 1024).toFixed(0)}KB, and it stayed up`);
console.log(`    ${t(!lost.length && !hollow.length)}  ⛔ every table is where it was: ${TABLES.map((x) => `${x} ${after[x]}`).join(" · ")}`);
if (untested.length) {
  console.log(`       ⚑ ${untested.join(", ")} were EMPTY on both sides and are not evidence — a real`);
  console.log(`         journey through this gate joins an account; it does not yet post a job.`);
}
console.log(`    ${t(signedIn)}  ⛔ and the member who joined BEFORE the copy signs in AFTER the restore\n`);
console.log(`    ⚑ where a copy lives, and how often one is taken, is HIS — this proves the`);
console.log(`      mechanism. \`pg_dump\` is not on this machine; the copy is \`dumpDataDir()\`.\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); done(1); }
console.log("  The data can be put back.\n");
done(0);
