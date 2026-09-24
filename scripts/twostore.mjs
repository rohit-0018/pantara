/* ─── ROUND 31 · P1 · TWO PROCESSES, ONE STORE ──────────────────────────────

   ⛔ **THE ROW'S END, VERBATIM:** *"against one store that two processes can
   both hold, two server processes started at the same time see each other's
   work: an account created through the door on one is readable, signable-in and
   writable on the other, and stopping and restarting both leaves every member,
   session, credential, invite, job and settlement exactly where it was."*

   ⛔ **AND WHAT THIS CANNOT PROVE, SAID FIRST.** *Driven: `postgres`, `psql`,
   `pg_ctl`, `initdb`, `docker`, `podman`, `orbstack` and `brew` are all absent
   from this machine.* **So the store two processes hold is
   `scripts/store.mjs`, which owns the folder and answers over a wire — the
   construction the row hands the builder.** ⛑ **A green here is NOT a statement
   about his host.** *`scripts/ships.mjs` refuses to imply its fourth claim in
   exactly this way.*

   ⚑ **AND `npm run dev` IS UNTOUCHED.** *With no `PANTARA_DATABASE_URL`,
   `pg.ts` opens the folder exactly as it always has.*

     npm run twostore                                                        */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as pathJoin } from "node:path";
import { createServer as probe } from "node:net";

const freePort = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });

const DIR = mkdtempSync(pathJoin(tmpdir(), "pantara-two-"));
const STORE = await freePort();
const A = await freePort();
const B = await freePort();
const findings = [];
const kids = [];
const done = (c) => { for (const k of kids) { try { k.kill("SIGTERM"); } catch {} } try { rmSync(DIR, { recursive: true, force: true }); } catch {} process.exit(c); };

const up = async (url, path, tries = 90) => {
  for (let i = 0; i < tries; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    if (i % 10 === 9) console.log(`  … twostore — waiting for ${url} (${(i + 1) * 2}s)`);
    const ok = await fetch(`${url}${path}`, { method: path === "/ping" ? "POST" : "GET", body: path === "/ping" ? "{}" : undefined, signal: AbortSignal.timeout(8000) }).then(() => true).catch(() => false);
    if (ok) return true;
  }
  return false;
};

/* ─── ① THE STORE, AND THEN TWO SERVERS AGAINST IT ────────────────────────── */
const startStore = () => {
  const k = spawn("node", ["scripts/store.mjs", "--port", String(STORE), "--dir", DIR], { stdio: ["ignore", "pipe", "pipe"] });
  kids.push(k); return k;
};
let store = startStore();
if (!(await up(`http://127.0.0.1:${STORE}`, "/ping"))) { console.log("\n  ⛔ COULD NOT MEASURE — the store never came up.\n"); done(2); }

const env = { ...process.env, PANTARA_DATABASE_URL: `http://127.0.0.1:${STORE}` };
const serve = (port) => {
  const k = spawn("npx", ["next", "start", "-p", String(port)], { env, stdio: ["ignore", "pipe", "pipe"] });
  kids.push(k); return k;
};

/* ⛔ `next start` NEEDS A BUILD, AND WHETHER ONE EXISTS IS `P6`'s QUESTION.
   *This row is about the store. If there is no build, say so and stop at 2
   rather than reporting a store fault that is a build fault.* */
const { existsSync } = await import("node:fs");
if (!existsSync(".next/BUILD_ID")) {
  console.log("\n  ⛔ COULD NOT MEASURE — there is no build to start two servers from (`.next/BUILD_ID`). That is `P6`.\n");
  done(2);
}

let sA = serve(A), sB = serve(B);
const bothUp = (await up(`http://127.0.0.1:${A}`, "/welcome")) && (await up(`http://127.0.0.1:${B}`, "/welcome"));
if (!bothUp) { console.log("\n  ⛔ COULD NOT MEASURE — the two servers did not both come up.\n"); done(2); }

/* ─── ② ⛔ AN ACCOUNT MADE ON ONE IS READABLE AND WRITABLE ON THE OTHER ────── */
const h = `two${Date.now().toString(36)}`;
const joined = await fetch(`http://127.0.0.1:${A}/api/join`, {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.99.1.7" },
  body: JSON.stringify({ handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
    kind: "person", picked: ["SC"], capital: "none", consent: { record: "public", card: "private", contact: "members" } }),
});
const madeOnA = joined.status === 200;
if (!madeOnA) findings.push(`⛔ the account could not be made on the first server — ${joined.status}`);

/* the SECOND server must be able to sign that account in: it reads the same rows */
/* ⛔ THE DOOR IS A FORM, NOT A JSON ENDPOINT. *Driven: it answered 200 with no
   cookie because `form?.get("email")` found nothing in a JSON body — round 25's
   rule that the way IN works with scripting off, and `walk`'s no-JavaScript
   pass is why. The gate was posting the wrong shape at the right route.* */
const signed = await fetch(`http://127.0.0.1:${B}/api/signin`, {
  method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
  redirect: "manual",
  body: new URLSearchParams({ email: `${h}@pantara.test`, password: "a gate drives the product", to: "/" }),
});
/* ⛔ A REDIRECT IS NOT A SIGN-IN. *The first version accepted 302/303 — and a
   FAILED sign-in redirects too, to `/enter?no=1`. It passed on an account that
   had never been created.* **What proves it is the cookie the door sets.** */
const setCookie = signed.headers.get("set-cookie") ?? "";
const readOnB = setCookie.includes("pantara.session=") && !/pantara\.session=;|Max-Age=0/.test(setCookie);
if (!readOnB) findings.push(`⛔ the second server cannot sign in an account the first one created — ${signed.status}, set-cookie ${JSON.stringify(setCookie.slice(0, 60))}. The two do not share a store.`);

/* and WRITABLE: a second account, made on B, read back through A */
const h2 = `two${Date.now().toString(36)}b`;
const madeOnB = (await fetch(`http://127.0.0.1:${B}/api/join`, {
  method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.99.2.8" },
  body: JSON.stringify({ handle: h2, email: `${h2}@pantara.test`, password: "a gate drives the product",
    kind: "person", picked: ["SC"], capital: "none", consent: { record: "public", card: "private", contact: "members" } }),
})).status === 200;
const backOnA = (await fetch(`http://127.0.0.1:${A}/api/handle?h=${h2}`).then((r) => r.json()).catch(() => ({}))).ok === false;
if (!madeOnB) findings.push("⛔ the second server could not write");
if (!backOnA) findings.push("⛔ a member written on the second server is not there on the first — the two do not share a store");

/* ─── ③ ⛔ AND A RESTART LEAVES EVERYTHING WHERE IT WAS ────────────────────── */
const count = async (port) => (await fetch(`http://127.0.0.1:${port}/api/handle?h=${h}`).then((r) => r.json()).catch(() => ({}))).ok === false;
const beforeRestart = await count(A);
for (const k of [sA, sB, store]) { try { k.kill("SIGTERM"); } catch {} }
await new Promise((r) => setTimeout(r, 4000));
store = startStore();
if (!(await up(`http://127.0.0.1:${STORE}`, "/ping"))) { console.log("\n  ⛔ COULD NOT MEASURE — the store did not come back.\n"); done(2); }
sA = serve(A); sB = serve(B);
const backUp = (await up(`http://127.0.0.1:${A}/welcome`.replace("/welcome", ""), "/welcome")) && (await up(`http://127.0.0.1:${B}`, "/welcome"));
const afterRestart = backUp ? await count(A) : false;
if (!afterRestart) findings.push("⛔ the account is gone after stopping and restarting everything — the store does not outlive the process");

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  TWOSTORE — two processes, one store\n`);
console.log(`    ${t(madeOnA)}  an account is made through the door on the first server`);
console.log(`    ${t(readOnB)}  ⛔ and the SECOND server can sign it in — it reads the same rows`);
console.log(`    ${t(madeOnB && backOnA)}  ⛔ and the second can write, and the first sees it`);
console.log(`    ${t(beforeRestart && afterRestart)}  ⛔ and stopping and restarting everything leaves it exactly where it was\n`);
console.log(`    ⚑ the store two processes hold here is \`scripts/store.mjs\`. NOTHING that serves`);
console.log(`      Postgres is installed on this machine — driven — so a green here is the row's`);
console.log(`      construction working, and is NOT a statement about his host.\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); done(1); }
console.log("  The store outlives the process, and two processes can both hold it.\n");
done(0);
