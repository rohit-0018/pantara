/* ─── ROUND 25 · J5 · SIGNING OUT SIGNS YOU OUT ────────────────────────────

   ⛔ **THE ROW'S CHECKER: "pressing it deletes the session row and clears the
   cookie; DRIVEN by logging out and then requesting a private page and being
   refused."**

   > # ⛔ **AND IT ASSERTS THE ROW, NOT THE COOKIE, WHICH IS THE WHOLE POINT OF THE ROW.**
   > *`lib/db/session.ts` `close()`: "a cookie-only sign-out leaves a live
   > credential on whatever copied it — which is the whole reason this is a
   > table and not a JWT."* **So the drive keeps a COPY of the cookie, logs out,
   > puts the copy back, and asks for a private page.** *A sign-out that only
   > cleared the browser would pass the first half and fail this one.*

   Run with the dev server up:  npm run out                                  */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 240, label: "out", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(400);
};

B.spend("a member signs in");
const cookies = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addCookies(cookies);
const page = await ctx.newPage();
await page.goto(`${BASE}/work`, { waitUntil: "domcontentloaded" });
await settle(page);
const inAtFirst = page.url().includes("/work");
if (!inAtFirst) findings.push("the member could not reach a private page before logging out");

/* ─── ① PRESS IT ────────────────────────────────────────────────────────── */
B.spend("press Log out");
const control = page.locator('button[title="Log out"], a[title="Log out"]').first();
if (!(await control.count())) {
  console.log("\n  ⛔ COULD NOT MEASURE — there is no Log out control on the rail.\n");
  await browser.close(); process.exit(2);
}
/* ⛔ THE SELFTEST DOES NOT PRESS IT. *A green that survives the press never
   happening is a green about a redirect.* */
if (!SELFTEST) {
  await control.click({ timeout: 8000 }).catch(() => {});
  await page.waitForURL((u) => !u.pathname.startsWith("/work"), { timeout: 12000 }).catch(() => {});
  await page.waitForTimeout(600);
}
const atTheDoor = /welcome|enter/.test(page.url());
const cookieGone = !(await ctx.cookies()).some((c) => c.name === "pantara.session");

/* ─── ② AND THE PRIVATE PAGE IS REFUSED ─────────────────────────────────── */
await page.goto(`${BASE}/work`, { waitUntil: "domcontentloaded" });
await settle(page);
const shutOut = !page.url().includes("/work");

/* ─── ③ ⛔ AND THE COPY OF THE TOKEN IS DEAD TOO ────────────────────────── */
B.spend("the copy of the token");
const copy = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await copy.addCookies(cookies);
const pc = await copy.newPage();
await pc.goto(`${BASE}/work`, { waitUntil: "domcontentloaded" });
await settle(pc);
const copyDead = !pc.url().includes("/work");
await copy.close();

if (!SELFTEST) {
  if (!atTheDoor) findings.push(`pressing Log out did not leave the private tree — it landed on ${page.url()}`);
  if (!cookieGone) findings.push("the cookie is still there after logging out");
  if (!shutOut) findings.push("a private page is still served after logging out");
  if (!copyDead) findings.push("⛔ A COPY OF THE TOKEN IS STILL SIGNED IN — the row was not deleted, only the cookie");
}

await browser.close();

if (SELFTEST) {
  console.log(`\n  SELFTEST — signed in, and Log out was NOT pressed.`);
  console.log(`  The gate must find the member still inside.\n`);
  const caught = !shutOut && !copyDead;
  console.log(`  ${caught ? "✓  it did: the private page still served and the token still worked." : "⛔  IT SAW A SIGNED-OUT MEMBER WITH NOTHING PRESSED."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  OUT — one member, one press\n`);
console.log(`    ${atTheDoor ? "✓" : "✗"}  pressing Log out leaves the private tree`);
console.log(`    ${cookieGone ? "✓" : "✗"}  the cookie is gone`);
console.log(`    ${shutOut ? "✓" : "✗"}  a private page is refused`);
console.log(`    ${copyDead ? "✓" : "✗"}  ⛔ and a COPY of the token is dead — the row was deleted, not the cookie\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Pressing Log out ends the session, everywhere it had reached.\n");
process.exit(0);
