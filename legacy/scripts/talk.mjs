/* ─── ROUND 24 · H3 · PROPOSE · CORRECT · RE-PROPOSE · AGREE · FIND IT ──────

   ⛔ **THE ROW'S CHECKER: "Propose · correct · re-propose · agree · find the
   bricks in the Market. RELOAD AT EVERY STEP. Driven to fail first by
   correcting and asserting the cut actually CHANGED rather than
   re-rendering."**

   > # ⛔ **"RATHER THAN RE-RENDERING" IS THE WHOLE INSTRUCTION AND IT IS A TRAP THIS REPO HAS FALLEN INTO BEFORE.**
   > *Round three's Workshop button re-rendered nine identical rows and printed
   > "Cut once." for it; round 23's `ActBtn` pill said "Accepted" over a page
   > that had not moved a pixel.* **So every assertion here is made after a real
   > `reload()`, against a COUNT the page carries** — never against the pill the
   > press left behind, which is a claim and not a state.

   ⛔ **AND IT DRIVES THE REFUSAL TOO.** *A correction the grammar cannot read
   must be written as a turn and change nothing — "nothing changed" is a state
   the member can see, and a correction quietly swallowed is the worst thing
   this row could ship.*

   Run with the dev server up:  npm run talk                                  */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, CANNOT_MEASURE } from "./_base.mjs";
import "./_ts.mjs";
await aim();

/* ⛔ THE MEMBER IS DERIVED, NOT TYPED. *`ines` runs two blocks against a plan
   that allows one and `bea` runs one against one, so the Workshop's own limit
   DISABLES the agreement — the product being right and the gate measuring the
   wrong member.* **A gate that needs a member in a particular state computes
   which**, from the same two functions the surface gates on. */
const { MEMBERS } = await import("../src/lib/seed.ts");
const { blockAllowance } = await import("../src/lib/blocks.ts");
const { makeBlockRefusals } = await import("../src/lib/escalation.ts");
const WHO = MEMBERS.map((m) => m.handle).find((h) => {
  const m = MEMBERS.find((x) => x.handle === h);
  const a = blockAllowance(h, m?.tier ?? "standard");
  return !a.atLimit && a.limit > 2 && !makeBlockRefusals(h).filter((r) => !r.rule.includes("running")).length;
});

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "talk", every: 20 });
const browser = await chromium.launch();
const findings = [];

const OBJECTIVE = "I want to launch a settlement layer for perps clearing on mainnet.";
const DROP = "Drop the third.";
const NONSENSE = "Make it more exciting please.";

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(400);
};
const read = (p) => p.evaluate(() => ({
  url: location.pathname + location.search,
  /* ⛔ THE COUNT THE PAGE CARRIES, not the pill the press left behind. */
  rows: document.querySelectorAll(".mk-row").length,
  turns: document.querySelectorAll(".mk-turns i").length,
  changed: document.querySelectorAll(".mk-turns i[data-changed]").length,
  objective: document.querySelector("[data-objective]")?.getAttribute("data-objective") ?? null,
  agree: [...document.querySelectorAll("button")].map((b) => b.textContent.trim()).find((t) => /^Agree it/.test(t)) ?? null,
  posted: /^Posted —/m.test((document.querySelector("main") ?? document.body).innerText),
}));
const press = async (p, label, note) => {
  const b = p.locator("button").filter({ hasText: new RegExp(`^${label}`) }).first();
  if (!(await b.count())) return false;
  await b.click({ timeout: 8000 });
  if (note !== undefined) {
    const box = p.locator("textarea[aria-label='Change something']").first();
    await box.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    if (await box.count()) await box.fill(note);
    /* ⛔ AN `asks` ACT CONFIRMS WITH "Send it", NOT "Yes, do it" — `ActBtn`
       reserves the second for a `decides` act, and the first version of this
       gate waited for a button that is never on this control. */
    const yes = p.locator("button").filter({ hasText: /^(Send it|Yes, do it)$/ }).first();
    await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    if (await yes.count()) await yes.click({ timeout: 8000 });
  }
  await p.waitForTimeout(1200);
  return true;
};

if (!WHO) {
  console.log("\n  ⛔ COULD NOT MEASURE — no member in the record has room in their plan to open a block.\n");
  await browser.close(); process.exit(CANNOT_MEASURE);
}
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.addCookies(await signIn(browser, WHO));
const page = await ctx.newPage();

/* ─── ① PROPOSE ─────────────────────────────────────────────────────────── */
B.spend("propose");
await page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(page);
await page.fill("#mk-ask", OBJECTIVE);
if (!(await press(page, "Cut it"))) {
  console.log("\n  ⛔ COULD NOT MEASURE — the Workshop offers no control that cuts.\n");
  await browser.close(); process.exit(CANNOT_MEASURE);
}
await page.waitForURL(/[?&]cut=/, { timeout: 10000 }).catch(() => {});
await page.reload({ waitUntil: "domcontentloaded" });
await settle(page);
const proposed = await read(page);
const kept = /[?&]cut=/.test(proposed.url);
if (!kept) findings.push(`the cut was not kept — after the press the address is ${proposed.url}`);
if (proposed.objective !== OBJECTIVE) findings.push(`the kept cut does not carry the sentence: "${proposed.objective}"`);
if (!proposed.rows) findings.push("the kept cut has no jobs in it");

/* ─── ② A CORRECTION THE GRAMMAR CANNOT READ CHANGES NOTHING AND SAYS SO ── */
B.spend("a correction it cannot read");
await press(page, "Change something", NONSENSE);
await page.reload({ waitUntil: "domcontentloaded" });
await settle(page);
const after0 = await read(page);
if (after0.rows !== proposed.rows) findings.push(`a correction the grammar cannot read moved the cut: ${proposed.rows} → ${after0.rows}`);
if (after0.turns < 1) findings.push("a correction the grammar cannot read was not kept as a turn");

/* ─── ③ CORRECT, AND THE CUT ACTUALLY CHANGES ───────────────────────────── */
B.spend("drop the third");
/* ⛔ THE SELFTEST DOES NOT PRESS IT. *A green that survives the correction never
   happening is a green about a re-render.* */
if (!SELFTEST) await press(page, "Change something", DROP);
await page.reload({ waitUntil: "domcontentloaded" });
await settle(page);
const after = await read(page);
const moved = after.rows === proposed.rows - 1;
if (!moved) findings.push(`⛔ THE CUT DID NOT CHANGE — ${proposed.rows} jobs before the correction and ${after.rows} after it`);
if (after.changed < 1) findings.push("no turn is marked as having changed the cut");

/* ─── ④ AGREE, AND ⑤ FIND THEM ──────────────────────────────────────────── */
let inMarket = false, codes = [];
if (!SELFTEST) {
  B.spend("agree");
  if (!after.agree) findings.push("a kept cut offers no agreement");
  else {
    await press(page, "Agree it");
    await page.waitForTimeout(1200);
    /* ⛔ THE CODES ARE READ OUT OF THE CONFIRMATION'S TEXT, NOT OUT OF ONE
       ELEMENT PER CODE. *The pill joins them with " · " inside a single span,
       so a per-element match finds nothing* — and the first version of this
       gate reported "the agreement named no job codes" against an agreement
       that had named four. */
    /* ⛔ THE CODES ARE READ OUT OF THE CONFIRMATION AND NOTHING ELSE. *The pill
       joins them with " · " inside one span, so a per-element match finds
       none; the whole page carries twenty-two codes from the sections below,
       so a page-wide match finds work this conversation never touched.*
       **Scope to the sentence the act returned.** */
    codes = await page.evaluate(() => {
      const pill = [...document.querySelectorAll("span")]
        .find((e) => /^Posted —/.test((e.innerText || "").trim()));
      return [...new Set((pill?.innerText ?? "").match(/\b[A-Z]{2}-\d{4}\b/g) ?? [])];
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await settle(page);
    const done = await read(page);
    if (done.agree) findings.push("the cut still offers an agreement after it was agreed");

    B.spend("find them in the Market");
    const code = codes[0];
    if (!code) findings.push("the agreement named no job codes");
    /* ⛔ ONE CODE PER JOB THAT WAS NOT A GAP. *A gap row is not posted —
       `agreeCut` says why — so the count is the cut minus its gaps, and the
       gate derives that rather than typing it.* */
    else if (codes.length > after.rows)
      findings.push(`the agreement named ${codes.length} codes for a cut of ${after.rows} jobs`);
    else {
      await page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
      await settle(page);
      inMarket = await page.evaluate(() => !/not found/i.test(document.title) && !!document.querySelector("[data-state]"));
      if (!inMarket) findings.push(`${code} was agreed and does not open`);
    }
  }
}

await browser.close();

if (SELFTEST) {
  console.log(`\n  SELFTEST — the conversation was started and "${DROP}" was NOT said.`);
  console.log(`  The gate must report the cut standing still.\n`);
  const caught = findings.some((f) => /THE CUT DID NOT CHANGE/.test(f));
  console.log(`  ${caught ? "✓  it did: " + findings.find((f) => /THE CUT DID NOT CHANGE/.test(f)) : "⛔  IT PASSED WITH NOTHING CORRECTED — its green is about a re-render."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  TALK — one conversation as @${WHO}, reloaded at every step\n`);
console.log(`    ${kept ? "✓" : "✗"}  proposed, and it is a row: ${proposed.url}`);
console.log(`    ${after0.rows === proposed.rows ? "✓" : "✗"}  a correction it could not read changed nothing, and is kept as a turn`);
console.log(`    ${moved ? "✓" : "✗"}  "${DROP}" — ${proposed.rows} jobs became ${after.rows}, after a reload`);
/* ⚑ THE PILL SHOWS THE FIRST FOUR AND SAYS SO WITH AN ELLIPSIS, so this line
   reports what the SURFACE named rather than what the act wrote — which is the
   right thing for a gate reading a page, and is why it is not compared to the
   job count on the nose. */
console.log(`    ${codes.length ? "✓" : "✗"}  agreed — the surface names ${codes.length} of them: ${codes.join(" · ")}`);
console.log(`    ${inMarket ? "✓" : "✗"}  and the first of them opens\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member corrects the cut, the cut changes, and the conversation is still there tomorrow.\n");
process.exit(0);
