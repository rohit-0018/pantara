/* ─── ROUND 27 · K3 · MONEY CAN LEAVE, AND SAYS SO WHEN IT CANNOT ──────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a member can hold one or more payout
   destinations, **proved rather than typed** · a release names the destination
   it went to · a failed payout is **its own state with its own row**, never a
   silent retry · **a member with no destination is told BEFORE they take paid
   work**, not after they finish it."*

   > # ⛔ **THE FOURTH IS THE ONE THAT ARRIVES IN TIME TO BE USEFUL, AND IT IS THE ONE A GATE HAS TO DRIVE FROM THE MARKET RATHER THAN FROM THE MONEY PAGE.**
   > *A member reading `/money` has already finished the work. A member standing
   > on a job they are about to take has not.*

   ⚑ **AND THE PARTNER IS NOT CONNECTED, WHICH IS THE STATE THIS DRIVE ASSERTS
   AGAINST.** *`lib/money/payout.ts` names the two environment variables and he
   places the values; with neither set, every path must refuse and say so.*
   **A drive that passed only with a partner connected would test nothing that
   ships today.**

   Run with the dev server up:  npm run paid                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "paid", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};
/* ⛔ THE SAME PRESS HELPER `npm run refund` ENDED UP WITH, AND FOR THE SAME
   FOUR REASONS: wait for the control, fill the TEXTAREA, read the refusal. */
const press = async (page, label, note) => {
  const btn = page.locator("button").filter({ hasText: label }).first();
  if (!(await btn.count())) return `no control matching "${label}"`;
  await btn.click({ timeout: 8000 }).catch(() => {});
  const go = page.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control";
  if (note) {
    const box = page.locator("textarea").last();
    if (!(await box.count())) return `no ask box for "${label}"`;
    await box.fill(note, { timeout: 6000 }).catch(() => {});
  }
  await go.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2400);
  const no = await page.locator(".cmp-refused").first().innerText().catch(() => null);
  return no ? `refused: ${no}` : null;
};

/* ─── ① A MEMBER WITH NOWHERE TO BE PAID ─────────────────────────────────── */
B.spend("a member joins");
const A = await signIn(browser);
const cA = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cA.addCookies(A);
const pA = await cA.newPage();

await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const money = await pA.locator("main").innerText();
const saysNowhere = /There is nowhere for finished work to be paid to/i.test(money);
const saysNoPartner = /No payments partner is connected/i.test(money);
if (!saysNowhere) findings.push("the money page does not say the member has nowhere to be paid");
if (!saysNoPartner) findings.push("⛔ the money page does not say there is no payments partner — the product is implying money can leave");

/* ─── ② ⛔ AND THEY ARE TOLD BEFORE THEY TAKE PAID WORK, NOT AFTER ────────── */
B.spend("standing on a job, before taking it");
/* somebody else's open job, found through the Market the way a member does */
const other = await signIn(browser);
const cO = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cO.addCookies(other);
const pO = await cO.newPage();
await pO.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pO);
const one = pO.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click().catch(() => {}); await pO.waitForTimeout(600); }
const postBtn = pO.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await postBtn.count()) { await postBtn.click().catch(() => {}); await pO.waitForTimeout(3500); }
const t = await pO.locator("main").innerText();
const i = t.indexOf("Posted —");
const code = i === -1 ? null : ([...t.slice(i).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) {
  console.log("\n  ⛔ COULD NOT MEASURE — no paid job could be posted, so there is nothing to be told about before taking.\n");
  await browser.close(); process.exit(2);
}

await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const onJob = await pA.locator("main").innerText();
/* ⛔ TOLD, AND STILL ABLE TO TAKE IT. *The first draft of the product appended
   this to the list that DISABLES the control, so with no payments partner
   nobody could take any paid job at all — the product not working rather than
   the product being honest.* **The row says TOLD.** */
const toldBefore = /Before you take this/i.test(onJob)
  && /No payments partner|nowhere for finished work|has not been proved/i.test(onJob);
const stillTakeable = await pA.locator("button").filter({ hasText: /^Take it$/ }).count();
if (!toldBefore) findings.push("⛔ a member with nowhere to be paid is NOT told on the job page — they would find out after finishing the work");
if (!stillTakeable) findings.push("⛔ being told has BLOCKED the take — with no payments partner that stops every member taking every paid job");

/* ─── ③ NAMING ONE IS NOT PROVING ONE ────────────────────────────────────── */
B.spend("naming a destination");
await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const named = await press(pA, /Name where you are paid/i, "GB29NWBK60161331926819");
if (named) findings.push(`the destination could not be named: ${named}`);
await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const afterName = await pA.locator("main").innerText();
const tailShown = /6819/.test(afterName);
const notProved = /has not been proved/i.test(afterName);
if (!tailShown) findings.push("the named destination is not shown by its last four characters");
if (!notProved) findings.push("⛔ a destination that nobody proved is not marked unproved — naming is being treated as proving");
/* ⛔ AND THE FULL REFERENCE IS NOT ON THE PAGE. *Four characters is the whole
   of what this platform stores; anything more is a leak of a bank detail.* */
const leaked = /GB29NWBK60161331926819|NWBK6016133192/.test(afterName);
if (leaked) findings.push("⛔ the full account reference is on the screen — the product is storing more than four characters");

/* ─── ④ A REFUSED PAYOUT IS A ROW, NOT A SILENCE ─────────────────────────────
   ⛔ **THE MEMBER HAS TO BE OWED SOMETHING FIRST, AND THE DRIVE EARNS IT.**
   *The first version pressed "Ask to be paid" on a member owed £0 and the act
   refused with "Name what you are asking for" — a true sentence about the wrong
   thing.* **So @A takes the job they were warned about and delivers it, which
   is what puts a figure in `owed` and is also the exact journey the warning was
   about.** */
B.spend("taking the job they were warned about, and delivering it");
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const took = await press(pA, /^Take it$/, "");
if (took) findings.push(`the warned member could not take the job: ${took}`);
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const delivered = await press(pA, /^Declare it done$/, "");
if (delivered) findings.push(`the holder could not declare it done: ${delivered}`);

B.spend("asking to be paid");
await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const owedNow = await pA.locator("main").innerText();
const isOwed = /Ask to be paid £/i.test(owedNow);
if (!isOwed) findings.push("after delivering, the member is not owed anything the money page will let them ask for");
const asked = await press(pA, /Ask to be paid £/i, "");
await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const afterAsk = await pA.locator("main").innerText();
const hasRow = /What you have asked for/i.test(afterAsk) && /Refused/i.test(afterAsk);
const rowSaysWhy = /No payments partner|not been proved|Nowhere to be paid/i.test(afterAsk);
if (!hasRow) findings.push(`⛔ a refused payout wrote no row a member can read${asked ? ` — the act said: ${asked}` : ""}`);
if (!rowSaysWhy) findings.push("the refused row does not say why it was refused");

if (SELFTEST) {
  const caught = saysNoPartner && toldBefore && !!stillTakeable && notProved && !leaked && hasRow;
  console.log(`\n  SELFTEST — the five things a product with no payments partner must not pretend, on @${A.handle}.\n`);
  console.log(`    ${saysNoPartner ? "✓" : "⛔"}  it says there is no partner`);
  console.log(`    ${toldBefore ? "✓" : "⛔"}  it says so BEFORE the work is taken`);
  console.log(`    ${stillTakeable ? "✓" : "⛔"}  and saying so does not block the take`);
  console.log(`    ${notProved ? "✓" : "⛔"}  naming a destination is not proving it`);
  console.log(`    ${!leaked ? "✓" : "⛔"}  and only four characters of it are kept`);
  console.log(`    ${hasRow ? "✓" : "⛔"}  a refused payout is a row, not a silence\n`);
  console.log(`  ${caught ? "✓  nothing here implies money can leave, because it cannot." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  PAID — @${A.handle}, who has nowhere to be paid, on a product with no payments partner\n`);
console.log(`    ${saysNowhere ? "✓" : "✗"}  the money page says there is nowhere for finished work to go`);
console.log(`    ${saysNoPartner ? "✓" : "✗"}  ⛔ and that no payments partner is connected`);
console.log(`    ${toldBefore ? "✓" : "✗"}  ⛔ they are told on the JOB, before taking it — not after finishing it`);
console.log(`    ${stillTakeable ? "✓" : "✗"}  ⛔ and being told does not stop them taking it`);
console.log(`    ${isOwed ? "✓" : "✗"}  delivering puts a figure in what they may ask for`);
console.log(`    ${tailShown ? "✓" : "✗"}  a named destination is shown by its last four characters`);
console.log(`    ${notProved ? "✓" : "✗"}  ⛔ naming one is not proving one`);
console.log(`    ${!leaked ? "✓" : "✗"}  ⛔ and the full reference is nowhere on the page`);
console.log(`    ${hasRow ? "✓" : "✗"}  ⛔ a refused payout is a row with its reason, never a silence\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The outbound half exists, and it is honest about having no partner.\n");
process.exit(0);
