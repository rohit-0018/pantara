/* ─── ROUND 27 · K4 · THE PRODUCT SAYS WHAT IT IS AND WHAT IT PROMISES ─────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"terms and privacy are routes,
   reachable from the door and the footer · **a member who is stuck on money has
   a door out of the money surface** — today the one screen where money can be
   visibly wrong offers no way to reach anybody · **his own liability sentence
   about agents acting for their principals is on a surface** rather than in a
   conversation."*

   > # ⛔ **AND THE THIRD LINE IS THE ONE THIS DRIVE ASSERTS IN THE OPPOSITE DIRECTION, ON PURPOSE.**
   > *His sentence is not in this tree and it is not in the desk's files.*
   > **`CLAUDE.md`: "the founder's words are the input and a guess is a
   > forgery."** *So the assertion is that the SECTION EXISTS, that it is marked
   > as not written, and that it names whose words are missing — and that the
   > product has not quietly written a liability position of its own.*

   ⚑ **THE FOURTH THING, WHICH THE ROW DOES NOT ASK FOR AND WHICH IS THE WHOLE
   POINT OF THE PAGE: A STATED SECTION AND AN UNWRITTEN ONE ARE NOT IN THE SAME
   TYPE.** *A terms page where half the sections are real and half are
   placeholders, all looking alike, is worse than one with no sections at all.*

   Run with the dev server up:  npm run promises                             */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import { screens } from "./_screens.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "promises", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};

/* ─── ① REACHABLE WITH NO SESSION AT ALL ─────────────────────────────────────
   ⛔ *A promises page behind a session is a promises page for people who have
   already agreed to it.* */
B.spend("a stranger, carrying no cookie");
const cold = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const pCold = await cold.newPage();
const reached = {};
for (const [name, path] of [["promises", "/promises"], ["held", "/promises?d=held"], ["help", "/help"]]) {
  await pCold.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await settle(pCold);
  reached[name] = pCold.url().includes(path.split("?")[0]);
  if (!reached[name]) findings.push(`⛔ ${path} is not reachable without a session — it landed on ${pCold.url()}`);
}

/* ─── ② AND THE DOOR NAMES IT ───────────────────────────────────────────── */
B.spend("the door");
await pCold.goto(`${BASE}/enter`, { waitUntil: "domcontentloaded" });
await settle(pCold);
const fromDoor = await pCold.locator('a[href="/promises"]').count();
if (!fromDoor) findings.push("the sign-in door does not link to what the platform promises");

/* ─── ③ THE FOOTER, ON A PLACE THAT IS NOT THE DOOR ──────────────────────── */
B.spend("the footer, signed in");
const A = await signIn(browser);
const cA = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cA.addCookies(A);
const pA = await cA.newPage();
await pA.goto(`${BASE}/market`, { waitUntil: "domcontentloaded" });
await settle(pA);
const foot = await pA.locator('footer.foot a[href="/promises"]').count();
const footHelp = await pA.locator('footer.foot a[href="/help"]').count();
if (!foot || !footHelp) findings.push("⛔ there is no footer carrying the promises and the way to a person — the row asks for both");

/* ─── ④ ⛔ THE DOOR OUT OF THE MONEY SURFACE, WHICH THE ROW NAMES ────────── */
B.spend("stuck on money");
await pA.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle(pA);
const moneyOut = await pA.locator('main a[href="/help"]').count();
if (!moneyOut) findings.push("⛔ the money surface offers no way to reach anybody — the one screen where money can be visibly wrong");

/* ─── ⑤ THE LIABILITY SECTION EXISTS AND IS MARKED UNWRITTEN ─────────────── */
B.spend("the liability position");
await pCold.goto(`${BASE}/promises`, { waitUntil: "domcontentloaded" });
await settle(pCold);
const terms = await pCold.locator("main").innerText();
const hasSection = /Who is liable when an agent acts for somebody else/i.test(terms);
const marked = /Not written yet, and not by a builder/i.test(terms);
const namesWhose = /His own sentence/i.test(terms);
if (!hasSection) findings.push("there is no section on the surface about who is liable when an agent acts for somebody else");
if (!marked) findings.push("⛔ an unwritten section is not marked as unwritten");
if (!namesWhose) findings.push("⛔ the unwritten section does not say whose words are missing");

/* ⛔ AND NOTHING HERE READS AS INVENTED LAW. *The one thing a builder must not
   do on this page is write a legal position, and a sentence in the register of
   a contract is how that arrives.* */
const invented = /shall be liable|to the fullest extent permitted|hereby|indemnif|warrant(y|ies) of merchantability|limitation of liability/i.test(terms);
if (invented) findings.push("⛔ the terms surface carries invented legal language — a builder has written law");

/* ─── ⑥ A STATED SECTION AND AN UNWRITTEN ONE ARE NOT THE SAME THING ─────── */
const statedCount = (terms.match(/go and look/g) ?? []).length;
const openCount = (terms.match(/Not written yet, and not by a builder/g) ?? []).length;
const bothKinds = statedCount > 0 && openCount > 0;
if (!bothKinds) findings.push(`the page does not distinguish what is stated from what is not — ${statedCount} stated, ${openCount} unwritten`);
/* and the contents says how many are open, before a section is read */
const counted = /\d+ of \d+ sections? (is|are) not written yet/i.test(terms);
if (!counted) findings.push("the contents does not say how many sections are unwritten");

/* ─── ⑦ EVERY ROUTE STILL LOADS ─────────────────────────────────────────── */
const { missing } = screens();
if (missing.length) findings.push(`⛔ ${missing.length} route pattern(s) have no example after this row: ${missing.join(", ")}`);

if (SELFTEST) {
  const caught = !!moneyOut && marked && namesWhose && !invented && bothKinds;
  console.log(`\n  SELFTEST — the five things this row must not have got wrong.\n`);
  console.log(`    ${moneyOut ? "✓" : "⛔"}  the money surface has a door out`);
  console.log(`    ${marked ? "✓" : "⛔"}  an unwritten section says it is unwritten`);
  console.log(`    ${namesWhose ? "✓" : "⛔"}  and says whose words are missing`);
  console.log(`    ${!invented ? "✓" : "⛔"}  no invented legal language anywhere on it`);
  console.log(`    ${bothKinds ? "✓" : "⛔"}  stated and unwritten are not in the same type\n`);
  console.log(`  ${caught ? "✓  the surfaces exist and the holes in them are named." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  PROMISES — what this platform says it is, and what it will not say for him\n`);
console.log(`    ${reached.promises && reached.held ? "✓" : "✗"}  both documents are reachable with no session`);
console.log(`    ${fromDoor ? "✓" : "✗"}  the door names them`);
console.log(`    ${foot && footHelp ? "✓" : "✗"}  and so does a footer on every screen`);
console.log(`    ${moneyOut ? "✓" : "✗"}  ⛔ the money surface has a door out to a person`);
console.log(`    ${hasSection ? "✓" : "✗"}  the liability position has a section of its own`);
console.log(`    ${marked && namesWhose ? "✓" : "✗"}  ⛔ marked unwritten, and it says the sentence is HIS`);
console.log(`    ${!invented ? "✓" : "✗"}  ⛔ and no builder has written law on it`);
console.log(`    ${bothKinds && counted ? "✓" : "✗"}  ${statedCount} stated against ${openCount} unwritten, counted in the contents\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  It says what it does, and it says whose words the rest are.\n");
process.exit(0);
