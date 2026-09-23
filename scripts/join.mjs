/* ─── ROUND 22 · E1 · A STRANGER BECOMES A MEMBER ───────────────────────────

   ⛔ **THE ROW'S CHECKER, VERBATIM:** *run the funnel end to end in a browser as
   a person who does not exist **and who carries no cookie**; assert a member row
   appears; close the context, reopen, sign in, assert it is the same member.*
   **Driven to fail first by submitting a handle that is already taken.**

   ⚑ **THE COOKIELESS HALF IS NOT A DETAIL.** `D4` made every route session-gated
   and the funnel is one of four public routes. *If that set is not in the tree,
   this gate reaches the front door and measures it.*

   Run with the dev server up:  npm run join                                 */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "join", every: 20 });
const browser = await chromium.launch();
const findings = [];
/* letters and digits only — the field strips everything else, and a gate that
   types what the field refuses is testing the gate */
const handle = `drive${Date.now().toString(36)}`;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(400);
};
const fresh = async () => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  return c;
};

/* ─── ① A PERSON WHO DOES NOT EXIST, CARRYING NO COOKIE ─────────────────── */
const c1 = await fresh();
const p = await c1.newPage();
await p.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p);
const reached = p.url().includes("/onboarding");
if (!reached) findings.push(`a visitor with no cookie cannot reach the funnel — landed on ${p.url()}`);
B.spend("the handle, refused and then free");

/* ─── ② A HANDLE THAT IS TAKEN IS REFUSED IN THE FORM ───────────────────── */
const box = p.locator('input[placeholder="yourname"]').first();
await box.fill("ines", { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1400);
const onTaken = await p.locator("main").innerText();
const refusedTaken = /Taken by a member who is already here/i.test(onTaken);
if (!refusedTaken) findings.push("a handle that is already a member's was not refused as it was typed");
const nextDisabled = await p.locator('button:has-text("Next"), button:has-text("Answer this first")').first()
  .isDisabled().catch(() => false);
if (!nextDisabled) findings.push("⛔ the funnel lets a taken handle through step one — the eight answers would be refused at the end");

/* ─── ③ A FREE ONE IS SAID TO BE FREE ───────────────────────────────────── */
await box.fill(handle, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1400);
const onFree = await p.locator("main").innerText();
const saidFree = onFree.includes(`@${handle} is free`);
if (!saidFree) findings.push(`a free handle was not confirmed free — the field says: ${onFree.slice(0, 120).replace(/\n/g, " ")}`);

/* ─── ④ THE FUNNEL, END TO END ──────────────────────────────────────────── */
B.spend("the eight answers");
/* ⛔ A FINDING NAMES THE STEP IT STOPPED ON. The first version printed the
   first 160 characters of `main`, which is the page's own header on every step
   — a report that is identical whatever went wrong. */
const where = async () => ((await p.locator("main").innerText()).match(/Step \d of \d · [^\n]+/) || ["off the funnel"])[0];
const next = async () => {
  await p.locator('button:has-text("Next")').first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(500);
};
await next();                                                   /* → person or company */
await p.locator('button:has-text("A person")').first().click({ timeout: 8000 }).catch(() => {});
await next();                                                   /* → fields */
await p.locator("main button").filter({ hasText: /Front End/ }).first().click({ timeout: 8000 }).catch(() => {});
await next();                                                   /* → capital */
await p.locator("main button").filter({ hasText: /Under £50k/ }).first().click({ timeout: 8000 }).catch(() => {});
await next();                                                   /* → who sees you */
/* ⚑ THREE QUESTIONS ON ONE STEP, WHICH IS WHY THE BRIEF COUNTS EIGHT ANSWERS
   AND THE SCREEN SAYS SIX. Each group offers "Anyone" first. */
for (const g of [0, 1, 2]) {
  await p.locator("main button").filter({ hasText: /^Anyone$/ }).nth(g).click({ timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(150);
}
await next();                                                   /* → your first screen */
await p.locator("main button").filter({ hasText: /Take your first job/ }).first()
  .click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(400);

const finish = p.locator('button:has-text("Finish"), button:has-text("Making you a member")').first();
const canFinish = await finish.isEnabled().catch(() => false);
if (!canFinish) {
  findings.push(`the funnel could not be completed — it stopped on "${await where()}" with the last control disabled`);
} else {
  await finish.click({ timeout: 8000 }).catch(() => {});
  await p.waitForURL((u) => !u.pathname.startsWith("/onboarding"), { timeout: 15000 }).catch(() => {});
  await settle(p);
}
const landed = p.url();
if (!landed.includes(`/record/${handle}`))
  findings.push(`the funnel did not land on the member's own record — it landed on ${landed}`);
const arrival = await p.locator("main").innerText().catch(() => "");
if (!arrival.includes(`@${handle}`)) findings.push("the arrival does not name the member it just made");

/* ─── ⑤ THE ROW EXISTS, ASKED THROUGH THE PRODUCT ───────────────────────── */
const asked = await p.evaluate(async (h) => (await fetch(`/api/handle?h=${h}`)).json(), handle).catch(() => null);
const rowExists = asked && asked.ok === false && /Taken/i.test(asked.why ?? "");
if (!rowExists) findings.push("after joining, the handle is still reported free — no member row was written");

/* ─── ⑥ CLOSE THE BROWSER, COME BACK, SIGN IN ───────────────────────────── */
B.spend("close it, come back, sign in");
await c1.close();
const c2 = await fresh();
const p2 = await c2.newPage();
await p2.goto(BASE + "/enter", { waitUntil: "domcontentloaded" });
await settle(p2);
const door = await p2.locator("main").innerText();
const listed = door.includes(`@${handle}`);
if (!listed) findings.push("the door does not list the member who just joined — they cannot come back");
await p2.locator(`button[name="handle"][value="${handle}"]`).first().click({ timeout: 8000 }).catch(() => {});
await p2.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 15000 }).catch(() => {});
await p2.goto(BASE + "/record", { waitUntil: "domcontentloaded" });
await settle(p2);
const sameMember = p2.url().includes(`/record/${handle}`);
if (!sameMember) findings.push(`signing back in is not the same member — /record went to ${p2.url()}`);

if (SELFTEST) {
  const caught = refusedTaken && nextDisabled;
  console.log(`\n  SELFTEST — the taken handle "ines", submitted into the first field.`);
  console.log(`  ${caught ? "✓  refused in the form, and the step will not advance." : "⛔  IT WENT THROUGH."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  JOIN — a person who did not exist, carrying no cookie, is @${handle}\n`);
console.log(`    ${reached ? "✓" : "✗"}  the funnel is reachable with no session`);
console.log(`    ${refusedTaken && nextDisabled ? "✓" : "✗"}  a taken handle is refused AS IT IS TYPED, and step one will not advance`);
console.log(`    ${saidFree ? "✓" : "✗"}  a free one is said to be free, in the field`);
console.log(`    ${landed.includes(`/record/${handle}`) ? "✓" : "✗"}  the last control is an act: it lands on the member's own record`);
console.log(`    ${rowExists ? "✓" : "✗"}  the row exists — the handle now reads as taken`);
console.log(`    ${listed && sameMember ? "✓" : "✗"}  close the browser, come back, sign in: the same member\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A stranger becomes a member, and the row is theirs.\n");
process.exit(0);
