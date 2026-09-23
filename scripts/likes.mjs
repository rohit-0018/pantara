/* ─── ROUND 21 · D7 · A LIKE AND A REPLY ARE WRITES TOO ─────────────────────

   ⛔ **THE ROW'S CHECKER, VERBATIM:** *press like twice as one member — the
   count returns to where it started and the table holds no row · press it as
   two members — two rows, count of two · then reload · a reply asserts the same
   three things as `D5`.*

   ⚑ **IT POSTS ITS OWN SUBJECT FIRST, AND THAT IS NOT INCIDENTAL.** A brand new
   post starts at **0 likes**, so every figure below is an absolute number rather
   than a delta against whatever the feed happened to hold — *and the arithmetic
   this row exists to delete is exactly a delta against a number nobody checked.*

   Run with the dev server up:  npm run likes                                */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 360, label: "likes", every: 20 });
const browser = await chromium.launch();
const findings = [];
const mark = `like-${Date.now().toString(36)}`;

const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};
const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(450);
};
const mine = (p) => p.locator("article").filter({ hasText: mark }).first();
const likeBtn = (p) => mine(p).locator("button[aria-pressed]").first();
/* ⛔ THE FIGURE IS READ OFF `data-figure`, NOT OFF THE TEXT, AND THE FIRST
   VERSION OF THIS GATE READ THE TEXT. A number in this product goes to
   `SpringNum`, which ROLLS its digits — so `innerText` on the button returns the
   whole odometer column and one press read **2345678901234567700**. *`Tally`
   and `SpringNum` both write the resting value to `data-figure` precisely so an
   instrument can ask what the figure IS rather than what is on its way past;
   `at-rest.mjs` has polled that attribute since round twenty.* **An animated
   figure cannot be read with innerText, and a gate that tries reports a number
   nobody has ever seen.** */
const countOn = async (p) => {
  const t = await likeBtn(p).locator("[data-figure]").first()
    .getAttribute("data-figure").catch(() => null);
  return t === null ? -1 : Number(String(t).replace(/[^0-9-]/g, ""));
};
const press = async (p) => {
  await likeBtn(p).click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(900);
};

/* ─── THE SUBJECT: ONE POST, WRITTEN NOW, LIKED BY NOBODY ────────────────── */
const a = await ctxFor("ines");
const p = await a.newPage();
await p.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await settle(p);
B.spend("write the post this row acts on");
await p.locator('button:has-text("Say something, ask for something")').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(350);
await p.locator("textarea").first().fill(`Something to press · ${mark}`, { timeout: 8000 }).catch(() => {});
await p.locator("button").filter({ hasText: /^(Say|Posting…)$/ }).last().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1600);
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
if (!(await mine(p).count())) {
  console.log("\n  ⛔ COULD NOT MEASURE — the post this row acts on was not written.\n");
  await browser.close(); process.exit(2);
}

const start = await countOn(p);
if (start !== 0) findings.push(`a post written a second ago already reads ${start} likes`);

/* ─── ① PRESS IT TWICE AS ONE MEMBER ────────────────────────────────────── */
B.spend("press it twice as one member");
await press(p);
const afterOne = await countOn(p);
if (afterOne !== 1) findings.push(`one press reads ${afterOne}, not 1`);
await press(p);
const afterTwo = await countOn(p);
if (afterTwo !== 0) findings.push(`pressing twice reads ${afterTwo}, not back to 0 — one member counts once`);
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const afterReload = await countOn(p);
const pressedAfterReload = await likeBtn(p).getAttribute("aria-pressed").catch(() => null);
if (afterReload !== 0) findings.push(`after a reload it reads ${afterReload} — the second press left a row behind`);
if (pressedAfterReload === "true") findings.push("after a reload the mark is still lit — the row was not deleted");

/* ─── ② TWO MEMBERS, TWO ROWS ───────────────────────────────────────────── */
B.spend("two members, two rows");
await press(p);
const b2 = await ctxFor("bea");
const p2 = await b2.newPage();
await p2.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await settle(p2);
const beaSees = await countOn(p2);
if (beaSees !== 1) findings.push(`a second member's browser reads ${beaSees} after one like, not 1`);
const beaPressed = await likeBtn(p2).getAttribute("aria-pressed").catch(() => null);
if (beaPressed === "true") findings.push("somebody else's like is drawn as the viewer's own");
await press(p2);
const two = await countOn(p2);
if (two !== 2) findings.push(`two members reads ${two}, not 2`);
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const backOnIso = await countOn(p);
const stillLit = await likeBtn(p).getAttribute("aria-pressed").catch(() => null);
if (backOnIso !== 2) findings.push(`the first member's reload reads ${backOnIso}, not 2`);
if (stillLit !== "true") findings.push("the first member's own like did not survive their reload");

/* ─── ③ A REPLY, AND THE SAME THREE THINGS D5 ASKED OF A POST ───────────── */
B.spend("a reply is a write");
const rmark = `${mark}-reply`;
await mine(p).locator('button[aria-label="reply"]').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(400);
await mine(p).locator("textarea").first().fill(`Answering it · ${rmark}`, { timeout: 8000 }).catch(() => {});
await mine(p).locator("button").filter({ hasText: /^(Reply|Writing…)$/ }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1600);
const saidHere = await mine(p).innerText();
const namedRow = /Written · under your name/i.test(saidHere) && /posts\[/.test(saidHere);
if (!namedRow) findings.push("the reply panel does not say it wrote a row and name it");
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const replySurvived = (await mine(p).innerText()).includes(rmark);
if (!replySurvived) findings.push("the reply is gone after a reload — it was never written");
await p2.reload({ waitUntil: "domcontentloaded" });
await settle(p2);
const replyElsewhere = (await mine(p2).innerText()).includes(rmark);
if (!replyElsewhere) findings.push("a second member cannot see the reply");

/* ─── ④ AND THE TWO ACTS THAT DO NOT WRITE SAY SO, IN THE SAME PANEL ────── */
B.spend("the acts that do not write");
await mine(p).locator('button[aria-label="quote"]').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(400);
await mine(p).locator("textarea").first().fill("A quote that will not be written", { timeout: 8000 }).catch(() => {});
await mine(p).locator("button").filter({ hasText: /^Quote it$/ }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(700);
const quoteSays = await mine(p).innerText();
const honest = /Not written/i.test(quoteSays) && /Round 23/i.test(quoteSays);
if (!honest) findings.push("a quote still confirms as if it wrote something — one act persists and two lie");

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL: ask the count assertion for a number the press cannot
     have produced. A check that has only ever printed ✓ is not a check. */
  const wrong = afterOne !== 2;
  console.log(`\n  SELFTEST — asserting one press reads 2, which it cannot.`);
  console.log(`  ${wrong ? "✓  the count assertion says no." : "⛔  IT SAID YES — the reader is reading nothing."}\n`);
  await browser.close();
  process.exit(wrong ? 0 : 1);
}

await browser.close();

console.log(`\n  LIKES — one post written now, marked ${mark}, liked by nobody\n`);
console.log(`    ${start === 0 && afterOne === 1 ? "✓" : "✗"}  it starts at 0 and one press reads 1`);
console.log(`    ${afterTwo === 0 && afterReload === 0 ? "✓" : "✗"}  pressing twice returns to 0, and a reload agrees — one member counts once`);
console.log(`    ${beaSees === 1 && two === 2 ? "✓" : "✗"}  a second member sees the first like and their own makes 2`);
console.log(`    ${backOnIso === 2 && stillLit === "true" ? "✓" : "✗"}  and the first member's reload reads 2, with their own mark lit`);
console.log(`    ${namedRow && replySurvived && replyElsewhere ? "✓" : "✗"}  a reply names its row, survives a reload, and a second member sees it`);
console.log(`    ${honest ? "✓" : "✗"}  the quote says plainly that it wrote nothing, and which round owns it\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The number beside a post is the number of rows.\n");
process.exit(0);
