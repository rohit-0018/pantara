/* ─── ROUND 23 · G3 · A JOB MOVES THROUGH ITS LIFE ──────────────────────────

   ⛔ **THE ROW'S CHECKER: "drive a job end to end as two different signed-in
   members, in two browser contexts: issued · taken · delivered · ticked by one
   · STILL OPEN · ticked by the other · closed. Driven to fail first by ticking
   twice as the same member and asserting it does not close."**

   > # ⛔ **THE TWO-SIDED TICK IS THE PRODUCT'S THESIS AND NOT A DETAIL.**
   > *`types.ts`, since round one: "BOTH PARTIES TICK… Neither can approve alone
   > and neither can approve for the other."* **A one-sided close is the single
   > most damaging thing this round could ship**, so the middle assertion — *it
   > is STILL OPEN after one tick* — is the one that matters most.

   Run with the dev server up:  npm run life                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { BRICKS } = await import("../src/lib/seed.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "life", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(500);
};
const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};
/* ⛔ THE CONFIRM IS WAITED FOR, NOT SLEPT PAST. *A fixed 400ms passed on three
   runs and failed on the fourth — `PR-0115 did not close when the second side
   ticked` — because the panel had not opened yet and the confirm was never
   pressed.* **A gate that is flaky is a gate whose green means nothing**, and
   the fix is to wait for the thing rather than for a number. */
const press = async (p, label) => {
  const b = p.locator("button").filter({ hasText: new RegExp(`^${label}$`) }).first();
  if (!(await b.count())) return false;
  await b.click({ timeout: 8000 }).catch(() => {});
  /* a `decides` act asks first — the confirm is inside the panel it opens */
  const yes = p.locator("button").filter({ hasText: /^Yes, do it$/ }).first();
  await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
  if (await yes.count()) await yes.click({ timeout: 8000 }).catch(() => {});
  /* and the act's own pill is the thing that says it landed */
  await p.locator("span").filter({ hasText: /Written|Taken|Ticked|Delivered|Handed|closed|tick/i }).first()
    .waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(700);
  return true;
};
/* ⛔ THE STATE IS AN ATTRIBUTE, NOT A WORD ON THE PAGE. The first version read
   `main`'s text for "verified" and got a yes from a legend and a tooltip — it
   reported that one tick had closed a job when nothing had closed. *Round 21
   paid for exactly this on a figure that rolls its digits.* */
const stateOf = async (p) => {
  const all = await p.locator("[data-state]").evaluateAll((els) => els.map((e) => e.getAttribute("state") ?? e.dataset.state));
  return all[0] ?? "";
};

/* ─── THE SUBJECT: AN OPEN JOB, AND A MEMBER WHO IS NOT ITS ISSUER ───────── */
B.spend("find a job this drive can actually take");
const open = BRICKS.filter((b) => b.state === "open" && !b.holder && b.visibility === "public");
let code = null, issuer = null, taker = null;
const takers = ["bea", "ines", "marguerite", "yuki", "priya"];
const probe = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
for (const b of open.slice(0, 14)) {
  for (const t of takers) {
    if (t === b.issuer) continue;
    const c = await ctxFor(t);
    const p = await c.newPage();
    await p.goto(`${BASE}/brick/${b.code}`, { waitUntil: "domcontentloaded" });
    await settle(p);
    const can = await p.locator("button").filter({ hasText: /^Take it$/ }).count();
    await c.close();
    if (can) { code = b.code; issuer = b.issuer; taker = t; break; }
  }
  if (code) break;
}
await probe.close();
if (!code) {
  console.log("\n  ⛔ COULD NOT MEASURE — no open job in the record can be taken by any of the drive's members.\n");
  await browser.close(); process.exit(2);
}

/* ─── ① TAKEN ───────────────────────────────────────────────────────────── */
B.spend(`${taker} takes ${code}`);
const cT = await ctxFor(taker);
const pT = await cT.newPage();
await pT.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pT);
if (!(await press(pT, "Take it"))) findings.push(`${taker} cannot see Take it on ${code}`);
await pT.reload({ waitUntil: "domcontentloaded" });
await settle(pT);
const took = (await stateOf(pT)) === "held";
if (!took) findings.push(`${code} does not read as held after ${taker} took it`);

/* ─── ② DELIVERED, AND THAT IS THE HOLDER'S TICK ────────────────────────── */
B.spend("delivered");
if (!(await press(pT, "Declare it done"))) findings.push("the holder cannot see Declare it done");
await pT.reload({ waitUntil: "domcontentloaded" });
await settle(pT);
const delivered = (await stateOf(pT)) === "delivered";
if (!delivered) findings.push(`${code} does not read as delivered after the holder declared it`);

/* ─── ③ ⛔ AND IT IS STILL OPEN. ONE TICK CLOSES NOTHING. ────────────────── */
const closedEarly = (await stateOf(pT)) === "verified";
if (closedEarly) findings.push("⛔ ONE TICK CLOSED IT — the job closed on the holder's word alone");

/* ─── ④ THE SAME MEMBER TICKING AGAIN CHANGES NOTHING ───────────────────── */
B.spend("the same member ticks again");
await press(pT, "Tick that it is done");
await pT.reload({ waitUntil: "domcontentloaded" });
await settle(pT);
const stillOpen = (await stateOf(pT)) !== "verified";
if (!stillOpen) findings.push("⛔ the holder ticking twice closed it — one member counted as two sides");

/* ─── ⑤ THE OTHER SIDE TICKS, AND IT CLOSES ─────────────────────────────── */
B.spend("the issuer ticks");
const cI = await ctxFor(issuer);
const pI = await cI.newPage();
await pI.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pI);
if (!(await press(pI, "Tick that it is done"))) findings.push(`the issuer ${issuer} cannot see the tick`);
await pI.reload({ waitUntil: "domcontentloaded" });
await settle(pI);
const closed = (await stateOf(pI)) === "verified";
if (!closed) findings.push(`${code} did not close when the second side ticked`);

if (SELFTEST) {
  console.log(`\n  SELFTEST — ${taker} ticked twice on ${code}, from the holder's side.`);
  console.log(`  ${stillOpen ? "✓  it did not close: one member is not two sides." : "⛔  IT CLOSED ON ONE MEMBER'S WORD."}\n`);
  await browser.close();
  process.exit(stillOpen ? 0 : 1);
}

await browser.close();

console.log(`\n  LIFE — ${code}, issued by @${issuer}, taken by @${taker}\n`);
console.log(`    ${took ? "✓" : "✗"}  taken — the clock is running`);
console.log(`    ${delivered ? "✓" : "✗"}  delivered — and that is the holder's tick`);
console.log(`    ${!closedEarly && stillOpen ? "✓" : "✗"}  ⛔ STILL OPEN after one tick, and after the same member ticked twice`);
console.log(`    ${closed ? "✓" : "✗"}  closed when the OTHER side ticked\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A job closes when both sides tick it, and never before.\n");
process.exit(0);
