/* ─── ROUND 28 · L1 · A POSTED BRICK CARRIES WHAT IT PAYS IN ───────────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a member posts a brick that offers
   equity, and the record knows it is not cash."*

   > # ⛔ **AND THE THING THAT LOOKED LIKE A DECLARATION WAS `localStorage`.**
   > *`lib/accept.ts:25` — one browser-global key, **not keyed by member**, so
   > two members on one device shared one.* **`grep -rn
   > "readAcceptance|defaultAcceptance" src/server/acts/` returned ZERO: no
   > server act could read it, and `postBrick` is a server act.**
   > ⛔ **And the fallback was worst for exactly the member this round is
   > about:** *it derived the accepted kinds from FIXTURE bricks the member
   > holds, falling back to `["cash"]` — and a brand-new member holds none.*

   ⚑ **SO THE ASSERTION IS A ROUND TRIP THROUGH STORAGE, NOT A CLICK.** *Post
   in equity, reload the job's own page in a second browser, and read what it
   says it pays in.* **A control that sets state and a record that keeps it are
   two different claims, and this round exists because the first was passing for
   the second.**

   Run with the dev server up:  npm run kind                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { ASSET_LABEL } = await import("../src/lib/types.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "kind", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};

/* ─── ① A BRAND-NEW MEMBER IS OFFERED ALL EIGHT ─────────────────────────────
   ⛔ *The old derivation gave them cash and nothing else, for ever.* */
B.spend("a member joins and opens the Workshop");
const A = await signIn(browser);
const cA = await browser.newContext({ viewport: { width: 1440, height: 1200 } });
await cA.addCookies(A);
const pA = await cA.newPage();
await pA.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pA);
const one = pA.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(700); }

const desk = await pA.locator("main").innerText();
const offered = Object.values(ASSET_LABEL).filter((l) => desk.includes(l));
const allEight = offered.length === Object.keys(ASSET_LABEL).length;
if (!allEight)
  findings.push(`⛔ a brand-new member is offered ${offered.length} of ${Object.keys(ASSET_LABEL).length} kinds — the declaration is a gate, not a default`);

/* ⛔ THE MARKET'S OWN COUNT, BEFORE. *Read through the product, from the rail
   the Market draws — `lensCount("barter", you)` is what that figure is.* */
const barterBefore = await (async () => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(A); const q = await c.newPage();
  await q.goto(`${BASE}/market/barter`, { waitUntil: "domcontentloaded" });
  await settle(q);
  const m = (await q.locator("main").innerText()).match(/Paid without cash\s*\n\s*(\d+)/);
  await c.close();
  return m ? Number(m[1]) : null;
})();

/* ─── ② POST ONE IN EQUITY ──────────────────────────────────────────────── */
B.spend("posting in equity");
const equity = pA.locator("button").filter({ hasText: /^Equity$/ }).first();
if (!(await equity.count())) findings.push("there is no control for equity on the Workshop");
else { await equity.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(400); }

const post = pA.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await post.count() && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {});
  await pA.waitForTimeout(3500);
}
const said = await pA.locator("main").innerText();
const at = said.indexOf("Posted —");
const code = at === -1 ? null : ([...said.slice(at).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) {
  console.log("\n  ⛔ COULD NOT MEASURE — nothing was posted, so there is no record to read a kind out of.\n");
  await browser.close(); process.exit(2);
}

/* ─── ③ ⛔ AND THE RECORD KNOWS IT IS NOT CASH — READ IN A SECOND BROWSER ───
   *A control that sets state and a record that keeps it are two different
   claims, and this round exists because the first was passing for the second.* */
B.spend("reading it back from storage");
const other = await signIn(browser);
const cB = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cB.addCookies(other);
const pB = await cB.newPage();
await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pB);
const onJob = await pB.locator("main").innerText();
const saysEquity = /in equity/i.test(onJob);
const saysCash = /Stated at posting, in cash/i.test(onJob);
if (!saysEquity) findings.push(`⛔ ${code} was posted in equity and its own page does not say so — the kind is not read back from storage`);
if (saysCash) findings.push("⛔ the job page still says cash — `db/jobs.ts` is stamping the literal");

/* ⛔ AND IT DOES NOT SAY "held". *`L1`'s own trap: `held` already means a
   `BrickState` AND an escrow figure, and a third meaning on the same table is
   one typo from a silent wrong number.* */
const collides = /Nothing is held/i.test(onJob);
if (collides) findings.push('⛔ the brick says "nothing is held" — `held` already means two other things on this table');
const saysUncommitted = /Nothing is committed/i.test(onJob);
if (!saysUncommitted) findings.push("the brick does not say that nothing is committed on either side");

/* ─── ④ THE MARKET AGREES WITH THE JOB ──────────────────────────────────── */
B.spend("the Market's own reading");
await pB.goto(`${BASE}/market/barter`, { waitUntil: "domcontentloaded" });
await settle(pB);
const lens = await pB.locator("main").innerText();
/* ⛔ THE COUNT, NOT THE CARD, AND TWO EARLIER PROBES WERE WRONG ABOUT WHY.
   > *First it searched `main`'s innerText for the code; then it asked for
   > `a[href="/brick/<code>"]`. **Both missed, and neither miss was the
   > product's: `components/lenses.tsx:213` draws `g.rows.slice(0, 8)` per asset
   > group**, so whether one job is on the page is a question about sort order.*
   ⚑ **THE LENS'S OWN FIGURE IS THE CLAIM.** *`lensCount("barter", you)` is what
   the rail prints, it counts every row rather than the drawn eight, and a job
   paying in equity must move it by exactly one.* */
const barterAfter = (() => {
  const m = lens.match(/Paid without cash\s*\n\s*(\d+)/);
  return m ? Number(m[1]) : null;
})();
const inBarter = barterBefore !== null && barterAfter !== null && barterAfter === barterBefore + 1;
if (!inBarter)
  findings.push(`⛔ ${code} pays in equity and "Paid without cash" went ${barterBefore} → ${barterAfter} — the Market and the record disagree`);

if (SELFTEST) {
  const caught = allEight && saysEquity && !saysCash && inBarter && !collides;
  console.log(`\n  SELFTEST — the four things a kind has to survive, on ${code}.\n`);
  console.log(`    ${allEight ? "✓" : "⛔"}  a brand-new member is offered all ${Object.keys(ASSET_LABEL).length}`);
  console.log(`    ${saysEquity && !saysCash ? "✓" : "⛔"}  the job's own page reads it back from storage`);
  console.log(`    ${inBarter ? "✓" : "⛔"}  and the Market's "Paid without cash" lens agrees`);
  console.log(`    ${!collides ? "✓" : "⛔"}  and nothing new on this table is called "held"\n`);
  console.log(`  ${caught ? "✓  a posted brick carries what it pays in, through storage." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  KIND — @${A.handle} posted ${code} in equity, and @${other.handle} read it\n`);
console.log(`    ${allEight ? "✓" : "✗"}  ⛔ a brand-new member is offered all ${Object.keys(ASSET_LABEL).length} kinds — the declaration is a default, not a gate`);
console.log(`    ${saysEquity ? "✓" : "✗"}  ⛔ the job's own page says what it pays in`);
console.log(`    ${!saysCash ? "✓" : "✗"}  and no longer says cash on every member-posted row`);
console.log(`    ${inBarter ? "✓" : "✗"}  ⛔ the Market's "Paid without cash" count went ${barterBefore} → ${barterAfter}`);
console.log(`    ${saysUncommitted && !collides ? "✓" : "✗"}  ⛔ and the wording is "nothing is committed" — "held" already means two other things\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A posted brick carries what it pays in, and the record keeps it.\n");
process.exit(0);
