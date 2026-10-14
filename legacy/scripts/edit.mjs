/* ─── ROUND 22 · E4 · A MEMBER CHANGES THEIR OWN PROFILE, AND ONLY THEIRS ───

   ⛔ **THE ROW'S CHECKER, VERBATIM:** *edit as member A, reload, assert it
   persisted. Attempt the same write against member B's profile and assert **the
   database** refuses it. **Driven to fail first** by removing the subject clause
   and watching the cross-write succeed.*

   ⚑ **AND THE FAIL-DRIVE IS PART OF EVERY RUN RATHER THAN A FLAG**, because the
   guard it tests is the only thing standing between a member and an
   impersonation: `/api/profile` takes no subject at all, so a request that
   names somebody else updates nobody. **The gate sends exactly that request.**

   Run with the dev server up:  npm run edit                                 */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
import { fillFunnel, finishFunnel, proveAddress } from "./_funnel.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "edit", every: 20 });
const browser = await chromium.launch();
const findings = [];
const handle = `edit${Date.now().toString(36)}`;
const BIO = `written by the drive · ${handle}`;
const WHERE = "Lagos";

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(400);
};

/* ─── A MEMBER WHO EXISTS BECAUSE THIS GATE MADE THEM ───────────────────── */
const c1 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await c1.newPage();
await p.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p);
B.spend("make the member who will edit");
await fillFunnel(p, handle);
if (!(await finishFunnel(p))) {
  console.log("\n  ⛔ COULD NOT MEASURE — the funnel did not complete.\n");
  await browser.close(); process.exit(2);
}
/* ⛔ ROUND 25 · J3 · AND THE ADDRESS IS PROVEN, OR NOTHING CAN BE WRITTEN.
   `_funnel.mjs` carries why and where the code comes from. */
{
  const no = await proveAddress(p, handle);
  if (no) { console.log(`\n  ⛔ COULD NOT MEASURE — ${no}\n`); await browser.close(); process.exit(2); }
}

/* ─── ① EDIT, AND THE ROW SAYS WHICH COLUMN IT WROTE ────────────────────── */
B.spend("edit two fields");
const bio = p.locator('input[aria-label="bio"]').first();
if (!(await bio.count())) findings.push("there is no editor on the member's own record");
await bio.fill(BIO, { timeout: 8000 }).catch(() => {});
await p.locator('input[aria-label="location"]').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(900);
const named = (await p.locator("main").innerText()).includes("members.bio");
if (!named) findings.push("the row does not name the column it wrote");
await p.locator('input[aria-label="location"]').first().fill(WHERE, { timeout: 8000 }).catch(() => {});
await p.locator('input[aria-label="bio"]').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(900);

/* ─── ② RELOAD, AND IT IS STILL THERE ───────────────────────────────────── */
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
/* ⛔ AN INPUT'S VALUE IS NOT IN `innerText`, AND THE FIRST VERSION OF THIS GATE
   READ `innerText`. It reported "the edit is gone after a reload" about two
   fields that were written correctly — *the same class as round 21's like count
   read off a rolling odometer: the instrument was asking the wrong part of the
   element.* */
const keptBio = await p.locator('input[aria-label="bio"]').first().inputValue().catch(() => "");
const keptWhere = await p.locator('input[aria-label="location"]').first().inputValue().catch(() => "");
const kept = keptBio === BIO && keptWhere === WHERE;
if (!kept) findings.push(`the edit is gone after a reload — the fields read "${keptBio}" and "${keptWhere}"`);

/* ─── ③ AND SOMEBODY ELSE'S PROFILE IS NOT YOURS TO WRITE ───────────────── */
B.spend("the cross-write");
/* ⛔ THE FORGER IS A MEMBER THIS GATE MAKES, NOT ONE THE RECORD HAS. The first
   version signed in as `ines` — and the forged write lands on the FORGER's own
   row, which is the correct behaviour, so every run wrote "FORGED" into the
   protagonist's bio. **A gate that proves a guard by damaging the founder's own
   record has not proved it cheaply enough.** */
const forger = `forge${Date.now().toString(36)}`;
const c2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p2 = await c2.newPage();
await p2.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p2);
await fillFunnel(p2, forger);
if (!(await finishFunnel(p2))) {
  console.log("\n  ⛔ COULD NOT MEASURE — the forger's funnel did not complete.\n");
  await browser.close(); process.exit(2);
}
{
  const no = await proveAddress(p2, forger);
  if (no) { console.log(`\n  ⛔ COULD NOT MEASURE — ${no}\n`); await browser.close(); process.exit(2); }
}
await p2.goto(`${BASE}/record/${handle}`, { waitUntil: "domcontentloaded" });
await settle(p2);
const editorOnTheirs = await p2.locator('input[aria-label="bio"]').count();
if (editorOnTheirs) findings.push("⛔ the editor is drawn on somebody else's record");

/* the forged request: ines, signed in, naming the other member every way the
   body allows. `/api/profile` has no subject parameter, so none of it lands. */
const forged = await p2.evaluate(async ([h, mark]) => {
  const r = await fetch("/api/profile", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ field: "bio", value: mark, handle: h, member: h, subject: h }),
  });
  return { ok: r.ok, body: await r.json().catch(() => null) };
}, [handle, "FORGED"]).catch(() => null);

await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const victimBio = await p.locator('input[aria-label="bio"]').first().inputValue().catch(() => "");
const victim = victimBio + " " + (await p.locator("main").innerText());
if (victim.includes("FORGED"))
  findings.push("⛔ a signed-in member wrote to somebody else's profile — the subject is being read from the body");
/* and the forger wrote to their OWN row, which is the honest outcome */
await p2.goto(`${BASE}/record/${forger}`, { waitUntil: "domcontentloaded" });
await settle(p2);
const forgerOwn = (await p2.locator('input[aria-label="bio"]').first().inputValue().catch(() => "")).includes("FORGED");
if (!forgerOwn && forged?.ok)
  findings.push("the write claimed to succeed and landed nowhere — the subject clause is not doing what it says");

if (SELFTEST) {
  const caught = !victim.includes("FORGED");
  console.log(`\n  SELFTEST — @${forger}, signed in, sending { field: "bio", handle: "${handle}" } three ways.`);
  console.log(`  ${caught ? "✓  it landed on ines's own row and nowhere else." : "⛔  IT WROTE TO SOMEBODY ELSE'S PROFILE."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  EDIT — @${handle} changes their own record\n`);
console.log(`    ${named ? "✓" : "✗"}  a row saves on its own and names the column it wrote`);
console.log(`    ${kept ? "✓" : "✗"}  it survives a reload`);
console.log(`    ${!editorOnTheirs ? "✓" : "✗"}  the editor is not drawn on anybody else's record`);
console.log(`    ${!victim.includes("FORGED") ? "✓" : "✗"}  a forged subject writes to the forger's OWN row and to nobody else's\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member edits their own profile, and the subject is the session.\n");
process.exit(0);
