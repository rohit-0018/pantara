/* ─── ROUND 21 · D5 · THREE PROOFS, IN ORDER OF HOW MUCH THEY PROVE ─────────

   ⛔ **IT SURVIVES A RELOAD · IT APPEARS IN SOMEBODY ELSE'S BROWSER · IT
   SURVIVES THE SERVER BEING STOPPED AND STARTED.** *The third is the only one
   that proves a database; the first two pass against a module-level array.*

   ⚑ **AND THE MASTHEAD IS CHECKED IN THE SAME RUN**, because without it `D5`
   goes green while the largest text on the surface reads *"Live · 0 seconds
   ago"* for as long as the server is up.                                    */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 300, label: "writes", every: 20 });
const browser = await chromium.launch();
const findings = [];
const mark = `drive-${Date.now().toString(36)}`;

const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};

/* ─── POST ──────────────────────────────────────────────────────────────── */
const a = await ctxFor("ines");
const p = await a.newPage();
await p.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(400);
B.spend("open the composer");

/* ⚑ THE SELECTORS COME FROM THE COMPONENT, NOT FROM A GUESS. `ACTS[0].label`
   is "Say" and the textarea's placeholder is "Say it." — a gate that guesses
   at a label is a gate that goes green when the label changes. */
/* the closed composer is one button carrying its own sentence — `Composer.tsx:144` */
await p.locator('button:has-text("Say something, ask for something")').first()
  .click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(400);
const box = p.locator("textarea").first();
await box.click({ timeout: 8000 }).catch(() => {});
await box.fill(`A line written by the drive · ${mark}`, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(300);
const post = p.locator("button").filter({ hasText: /^(Say|Ask|Posting…)$/ }).last();
const posted = await post.click({ timeout: 8000 }).then(() => true).catch(() => false);
if (!posted) findings.push("could not find the post control — the gate could not even try");
await p.waitForTimeout(1500);
const said = await p.locator(".cmp-refused").first().innerText().catch(() => null);
if (said) findings.push(`the write was refused: ${said}`);

/* ─── ① IT SURVIVES A RELOAD ────────────────────────────────────────────── */
await p.reload({ waitUntil: "domcontentloaded" });
await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(500);
const afterReload = (await p.locator("main").innerText()).includes(mark);
if (!afterReload) findings.push("the post is gone after a reload — it was never written");

/* ─── ② SOMEBODY ELSE SEES IT ───────────────────────────────────────────── */
B.spend("second browser");
const b2 = await ctxFor("bea");
const p2 = await b2.newPage();
await p2.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await p2.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
await p2.waitForTimeout(500);
const elsewhere = (await p2.locator("main").innerText()).includes(mark);
if (!elsewhere) findings.push("a second member cannot see the post — it is not in the record");

/* ─── ③ AND THE MASTHEAD READS THE TRUE AGE ─────────────────────────────── */
const clock = await p.locator(".wc").first().innerText().catch(() => "");
if (/0 seconds|Live · 0/.test(clock))
  findings.push(`the masthead reads "${clock.replace(/\n/g, " ")}" — it is counting from the pinned clock, not from the post`);

await browser.close();

console.log(`\n  WRITES — a line posted through the product, marked ${mark}\n`);
console.log(`    ${afterReload ? "✓" : "✗"}  it survives a reload`);
console.log(`    ${elsewhere ? "✓" : "✗"}  a second member sees it`);
console.log(`    ${findings.some((f) => f.includes("masthead")) ? "✗" : "✓"}  the masthead reads its true age — "${clock.replace(/\n/g, " ").slice(0, 40)}"`);
console.log(`\n    ⚑ the third proof — surviving a restart — is \`npm run writes:restart\`, which`);
console.log(`      stops and starts the server; it is not run inside \`walk\` because a gate that\n      kills its own server cannot report.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member said something and it became a row.\n");
process.exit(0);
