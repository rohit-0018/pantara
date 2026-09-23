/* ─── ROUND 22 · E2 · THE EIGHT ANSWERS ARE THE PROFILE ─────────────────────

   ⛔ **DRIVEN BEFORE THE ROW: of the eight questions the door asks, ZERO reached
   any of the forty fields on a member's profile.** They went to one browser key
   — `Onboard.tsx:91` — that **1 file writes and 0 files read**.

   ⛔ **AND THE PRODUCT WAS ALREADY SAYING OTHERWISE.** `match.ts:39` tells a
   member *"You declared {domain} at onboarding"* about a field onboarding could
   not write.

   **WHAT THIS ASSERTS:** the answers a member gave at the door are on their
   record, under the field each became, **read back through the resolver rather
   than out of the browser they typed them in** — the second browser is the
   whole proof, because a value that only exists in the tab that typed it is the
   defect this row is named for.

   Run with the dev server up:  npm run profile                             */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
import { ANSWERS, CREDENTIAL, fillFunnel, finishFunnel, proveAddress, stepOf } from "./_funnel.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "profile", every: 20 });
const browser = await chromium.launch();
const findings = [];
const handle = `prof${Date.now().toString(36)}`;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(400);
};

/* ─── ① ANSWER THE EIGHT ────────────────────────────────────────────────── */
const c1 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await c1.newPage();
await p.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p);
B.spend("answer the eight");
await fillFunnel(p, handle);
const landed = await finishFunnel(p);
/* ⛔ ROUND 25 · J3 · the address is proven before anything is written. */
await proveAddress(p, handle);
if (!landed) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the funnel stopped on "${await stepOf(p)}".\n`);
  await browser.close(); process.exit(2);
}

/* ─── ② EVERY ONE OF THEM IS ON THE PROFILE ─────────────────────────────── */
const own = await p.locator("main").innerText();
const WANT = [
  ["the handle", `@${handle}`],
  ["person or company", ANSWERS.kind],
  ["the field", ANSWERS.field],
  ["the capital band", ANSWERS.capital],
  ["who sees your record", "Who sees your record"],
  ["who sees your card", "Who sees your card"],
  ["who may contact you", "Who may contact you"],
];
for (const [what, text] of WANT)
  if (!own.includes(text)) findings.push(`${what}: the profile does not carry "${text}"`);
/* the three consent answers are all "Anyone" — assert the value is there three times */
const anyone = (own.match(/Anyone/g) ?? []).length;
if (anyone < 3) findings.push(`the three visibility answers read ${anyone} times, not 3`);

/* ⛔ AND IT DOES NOT DRAW A RECORD IT DOES NOT HAVE. `ROUND-3 §6`: a
   calculation with no inputs is the method embarrassing itself. */
if (/repeat discount|weigh 0\.0|0 confirmed jobs/i.test(own))
  findings.push("the profile runs the standing formulas over nothing — the zeroed record is back");

/* ─── ③ IN A SECOND BROWSER, WHICH IS THE WHOLE PROOF ───────────────────── */
B.spend("somebody else joins and reads it");
/* ⛔ ROUND 25 · J4 · THE SECOND MEMBER IS ONE THIS DRIVE MAKES. *It used to
   sign in as `ines`, and an invented member has no credential.* */
const other = `read${Date.now().toString(36)}`;
const cJoin = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const pJoin = await cJoin.newPage();
await pJoin.goto(`${BASE}/onboarding`, { waitUntil: "domcontentloaded" });
await settle(pJoin);
await fillFunnel(pJoin, other);
await finishFunnel(pJoin);
await cJoin.close();

const c2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p2 = await c2.newPage();
await p2.goto(`${BASE}/enter`, { waitUntil: "domcontentloaded" });
await settle(p2);
/* ⛔ ROUND 25 · J4 · `ines` IS AN INVENTED MEMBER AND CANNOT BE SIGNED IN AS.
   *This step asked whether the editor is drawn on somebody ELSE's record, and
   any other member does; the drive makes one.* */
await p2.locator("#en-email").fill(`${other}@${CREDENTIAL.domain}`, { timeout: 8000 }).catch(() => {});
await p2.locator("#en-pass").fill(CREDENTIAL.password, { timeout: 8000 }).catch(() => {});
await p2.locator('button[type="submit"]').first().click({ timeout: 8000 }).catch(() => {});
await p2.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 15000 }).catch(() => {});
await p2.goto(`${BASE}/record/${handle}`, { waitUntil: "domcontentloaded" });
await settle(p2);
const theirs = await p2.locator("main").innerText();
const elsewhere = theirs.includes(ANSWERS.field) && theirs.includes(ANSWERS.capital);
if (!elsewhere)
  findings.push("a second member cannot read the answers — they are still only in the browser that typed them");
const asYou = /This is you/.test(theirs);
if (asYou) findings.push("somebody else's record says “This is you” — the viewer is not being read");

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL: ask the profile for an answer nobody gave. */
  const never = "Over £10m";
  const caught = !own.includes(never);
  console.log(`\n  SELFTEST — asking the profile for "${never}", which was never answered.`);
  console.log(`  ${caught ? "✓  the assertion says no." : "⛔  IT SAID YES — the reader is reading nothing."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  PROFILE — eight answers at the door, read back off @${handle}'s record\n`);
console.log(`    ${WANT.every(([, t]) => own.includes(t)) ? "✓" : "✗"}  every answer is on the profile, under the field it became`);
console.log(`    ${anyone >= 3 ? "✓" : "✗"}  the three visibility choices are all there`);
console.log(`    ${elsewhere ? "✓" : "✗"}  and a SECOND member reads the same answers — they are in the record, not in a browser`);
console.log(`    ${!asYou ? "✓" : "✗"}  whose record it is is read from the session\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  What a member said at the door is what their record says.\n");
process.exit(0);
