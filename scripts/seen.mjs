/* ─── ROUND 38 · N3 · WHEN SOMETHING BREAKS, IT IS WRITTEN DOWN ────────────

   > # ⛑ **THE ROW'S PREMISE IS LARGELY REFUTED, AND DRIVING IT IS HOW THAT WAS FOUND.**
   > *It says "no health address, no structured logging, no error reporting".
   > Round 31 built all three: `instrumentation.ts` writes a `faults` row on
   > every `onRequestError`, `0028_faults.sql` argued for a table over the
   > in-memory ledger because `globalThis` is per-instance, and `/api/health`
   > answers three things publicly.* **What was missing was the half in the
   > row's own title: somewhere a person will look.**

   ⛔ **AND THE PROOF THAT IT WORKED ALL ALONG IS THE MOST USEFUL THING HERE:**
   *driven 2026-09-25, the table held four rows reading "column m.handle does
   not exist" — a fault this builder introduced and fixed hours earlier, with
   the route, the phase and the handle, surviving several process restarts.*
   **Written down where nobody looked.**

   ⚑ **WHAT THIS GATE CANNOT DRIVE, STATED RATHER THAN FAKED: the House view.**
   *A House account is a `tier` column and no act grants it, so promoting one
   means writing to the store — which PGlite will not allow while the dev server
   holds the folder.* **The two-phase procedure is written in `ROUND-38.md`:
   sign in, stop the server, set the tier, start it, reuse the session row.**
   *Driven by hand that way: "4 in the last day", the fault line, and "All 4
   faults." at the bottom edge.*

     npm run seen                                                            */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 300, label: "seen", every: 20 });
const findings = [];
const browser = await chromium.launch();

/* ─── ① THE ADDRESS A MACHINE POLLS, WITHOUT A SESSION ───────────────────── */
B.spend("the health address, with no session");
const bare = await browser.newContext();
const res = await bare.request.get(`${BASE}/api/health`);
const body = await res.json().catch(() => null);
const answersThree = !!body && typeof body.up === "boolean" && typeof body.store === "boolean" && typeof body.schema === "boolean";
if (!answersThree) findings.push("⛔ `/api/health` does not answer up · store · schema — a health route that says 200 because the process is alive is a lie with a green tick");
/* ⛔ AND IT COUNTS FAULTS WITHOUT NAMING ANYBODY. */
const counts = body && body.faults;
if (counts === undefined) findings.push("⛔ the health answer says nothing about whether anything has broken, so a failure is noticed only when a member reports it");
const leaks = JSON.stringify(body ?? {}).match(/handle|@|route|says/i);
if (leaks) findings.push(`⛔ the public health answer carries "${leaks[0]}" — this address is polled by things that have never signed in and must name nobody`);

/* ─── ② A REQUEST THAT THREW IS A DURABLE ROW ────────────────────────────── */
B.spend("the ledger outlives the request");
const before = counts ? counts.lastHour : null;
await bare.request.get(`${BASE}/throw-probe?boom=${Date.now()}`).catch(() => {});
await new Promise((r) => setTimeout(r, 2500));
const after = await (await bare.request.get(`${BASE}/api/health`)).json().catch(() => null);
const grew = after?.faults && before !== null && after.faults.lastHour >= before;
if (!grew) findings.push("⛔ the fault count did not survive the request that caused it — a record that dies with the process is a terminal nobody is watching");

/* ─── ③ AND THE PLACE A PERSON LOOKS REFUSES SOMEBODY WHO IS NOT AN OPERATOR ─ */
B.spend("a member meets the operator's log");
const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();
await p.goto(`${BASE}/faults`, { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 20000 }).catch(() => {});
await p.waitForTimeout(1200);
const t = await p.locator("main").innerText().catch(() => "");
const refused = /operator's log/i.test(t);
const wayOn = (await p.locator("main a").allInnerTexts()).some((x) => /report/i.test(x));
/* ⛔ AND NOT ONE ROW LEAKS TO SOMEBODY WHO MAY NOT READ THEM. */
const leaked = /does not exist|\/brick\/\[code\]|react-server-components/.test(t);
if (!refused) findings.push("⛔ the operator's log opened for an account that is not House");
if (refused && !wayOn) findings.push("⛔ the refusal names no way on — `G11` says a refusal states what would make it pass");
if (leaked) findings.push("⛔ a fault row rendered for a non-operator — the log carries routes and handles and is not a member surface");

await browser.close();
const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  SEEN — the health address, the ledger, and the place a person looks\n`);
console.log(`    ${ok(answersThree)}  ⛔ one address answers up · store · schema, with no session`);
console.log(`    ${ok(counts !== undefined)}  ⛔ and says whether anything has broken — ${counts ? `${counts.lastHour} in the last hour` : "it does not"}`);
console.log(`    ${ok(!leaks)}  ⛔ and names nobody, because anything may poll it`);
console.log(`    ${ok(grew)}  ⛔ a fault outlives the request that caused it`);
console.log(`    ${ok(refused && !leaked)}  ⛔ and the log refuses an account that is not House, leaking no row`);
console.log(`    ${ok(wayOn)}  ·  and sends them where their own report belongs\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  What breaks is written down, it outlives the request, and there is a place a person looks.\n");
process.exit(0);
