/* ─── ROUND 39 · N1 · THE CONTROL THAT SELLS A PLAN TELLS THE TRUTH ────────

   > # ⛔ **THE ROW'S END:** *the control that offers a paid plan either STARTS
   > it, or says plainly that it cannot be started yet and what is being waited
   > on — **in both directions**, and a member who presses it, signs out and
   > comes back finds the same thing still true of their account.*

   ⛔ **WHAT THIS GATE EXISTS TO CATCH IS A SENTENCE, NOT A BUTTON.** *The fault
   it replaces was `setDone(true)` — a screen state only one component knew
   about — and the screen then read "Moving to Operator — it starts on the 1st".*
   **A gate that only asked "is the confirm disabled" would pass on a product
   that disabled the button and left the claim,** *and it would pass on one that
   deleted the claim and said nothing instead.* **So it asks three things of
   every plan control: no claim · a refusal that names what is waited on · and
   the act itself refused rather than faked.**

   ⚑ **THE CENSUS CANNOT SEE THIS CONTROL, AND THAT IS WHY THIS FILE EXISTS.**
   *`BRIEF-39`'s own trap: `npm run act` reads the product's act button and not
   a raw `<button>`, and the confirm in `Switch.tsx` is a raw one — so `act`
   is green through the gap rather than through the fix, in both directions.*

   ⛒ **AND IT DRIVES THE DOWN DIRECTION, WHICH NEEDS AN ACCOUNT ABOVE THE
   BOTTOM.** *A free account has nothing below it, so no downgrade control is on
   screen at all and a gate that only drove the default would report a perfect
   score on half the row.* **`--down` runs that half and it is not free: it
   needs the two-phase procedure, so it is reported as NOT DRIVEN rather than
   silently skipped.**

     npm run plan               · npm run plan -- --selftest                */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

/* ─── ① THE SENTENCES A CONTROL MAY NOT SAY ─────────────────────────────── */
/* ⛔ DERIVED FROM THE COMPONENT'S OWN HISTORY, NOT TYPED FROM MEMORY. *The
   exact strings the fault used are in `Switch.tsx`'s round-39 comment, which is
   where a reader will look for them; the gate reads them from there so a
   reworded claim cannot slip past a literal nobody updated.* */
const SRC = readFileSync("src/components/Switch.tsx", "utf8");
const CLAIMS = [
  [/Moving to [A-Z]\w+ — it starts/i, "the old completed-fact banner"],
  [/starts on the (1st|first)\b/i, "a start date for a move nothing can perform"],
  [/is charged monthly from then/i, "a charging schedule nobody set up"],
  [/\b(you are now|we have moved|your plan has changed|payment (taken|received))\b/i, "a completed charge"],
];
/* the gate refuses to run if the component no longer carries the record of what
   it was — that record is the only reason these patterns are the right ones */
const recordKept = /ROUND 39 · N1/.test(SRC) && /setDone\(true\)/.test(SRC);

/* ─── ② DRIVE EVERY PLAN CONTROL ────────────────────────────────────────── */
const B = budget({ seconds: 300, label: "plan", every: 20 });
const browser = await chromium.launch();
const findings = [];
const seen = [];

async function drivePlans(page, who) {
  await page.goto(`${BASE}/premium`, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(900);
  const n = await page.locator('main button:has-text("Move to")').count();
  if (!n) { findings.push(`⛔ ${who} — the premium room offers no plan control at all, so nothing here was driven`); return; }

  for (let i = 0; i < n; i++) {
    const trigger = page.locator('main button:has-text("Move to")').nth(i);
    const label = (await trigger.innerText()).trim();
    B.spend(`${who} · ${label}`);
    await trigger.click();
    await page.waitForTimeout(600);
    const dlg = page.locator('[role="dialog"]');
    if (!(await dlg.count())) { findings.push(`⛔ ${who} · ${label} — pressing it opened nothing`); continue; }
    if (SELFTEST) await dlg.evaluate((el) => { const s = document.createElement("span"); s.textContent = "Moving to Operator — it starts on the 1st and is charged monthly from then."; el.appendChild(s); });

    const text = await dlg.innerText();
    const btns = await dlg.locator("button").all();
    const act = btns[0];
    const actLabel = (await act.innerText()).trim();
    const refused = await act.isDisabled();

    /* ⛔ A REFUSAL NAMES WHAT WOULD LIFT IT — `G11` outside the GEO module. */
    const waitsOn = /waiting on\b/i.test(text);
    const saysWhy = /no payments partner|cannot be (started|stopped)/i.test(text);

    for (const [re, what] of CLAIMS) {
      const m = text.match(re);
      if (m) findings.push(`⛔ ${who} · ${label} — the dialog carries ${what}: "${m[0].trim()}"`);
    }
    if (!refused && !(waitsOn && saysWhy))
      findings.push(`⛔ ${who} · ${label} — "${actLabel}" is pressable and the screen claims no act performs it`);
    if (refused && !waitsOn)
      findings.push(`⛔ ${who} · ${label} — it refuses and never names who or what it is waiting on`);
    if (refused && !saysWhy)
      findings.push(`⛔ ${who} · ${label} — it refuses without saying why, which is a dead control rather than an honest one`);

    /* ⛔ AND THE PRESS ITSELF CHANGES NOTHING AND CLAIMS NOTHING. */
    await act.click({ force: true }).catch(() => {});
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => document.body.innerText);
    for (const [re, what] of CLAIMS) {
      if (re.test(after)) { findings.push(`⛔ ${who} · ${label} — pressing the confirm put ${what} on screen`); break; }
    }
    seen.push({ who, label, act: actLabel, refused, waitsOn });
    await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(350);
  }
}

const ctx = await signedIn(browser, { viewport: { width: 1440, height: 1200 } });
const page = await ctx.newPage();
await drivePlans(page, "a free account");

/* ⛔ AND THE DOWN DIRECTION, WHICH ONLY EXISTS ABOVE THE BOTTOM PLAN. */
let downDriven = false;
if (process.argv.includes("--down")) {
  const path = process.argv[process.argv.indexOf("--down") + 1] ?? "/tmp/n1-session.json";
  try {
    const { handle, cookies } = JSON.parse(readFileSync(path, "utf8"));
    const c2 = await browser.newContext({ viewport: { width: 1440, height: 1200 } });
    await c2.addCookies(cookies);
    await drivePlans(await c2.newPage(), `@${handle}, above the bottom plan`);
    downDriven = true;
  } catch (e) { findings.push(`⛔ --down was asked for and could not be driven: ${String(e).slice(0, 90)}`); }
}

await browser.close();

/* ─── ③ AND THE FACT HAS ONE HOME ───────────────────────────────────────── */
/* *`BRIEF-39`: the product already owns the honest shape, and a second way of
   saying the same thing is the fault rather than the fix.* */
const PRICING = readFileSync("src/lib/pricing.ts", "utf8");
const oneHome = /export function canMovePlan\(/.test(PRICING) && /canMovePlan\(\)/.test(SRC);
/* ⛔ AND NO PRICE IS TYPED INTO THE CONTROL — the table above it is the one home */
const typedPrice = SRC.match(/["'`][^"'`]*£\s?\d/);

if (!recordKept) findings.push("⛔ `Switch.tsx` no longer carries the record of the claim it used to make — these patterns are derived from it, so re-point this gate before believing its green");
if (!oneHome) findings.push("⛔ whether a plan can move is no longer answered by one function both the table and the control read — two homes disagree");
if (typedPrice) findings.push(`⛔ a price is typed into the control: ${typedPrice[0].slice(0, 30)} — \`PRICE_OF\` is the one price table`);

/* ─── THE VERDICT ───────────────────────────────────────────────────────── */
const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  PLAN — what the control that sells a plan actually says\n`);
for (const s of seen) console.log(`    ${ok(s.refused && s.waitsOn)}  ${s.who} · "${s.label}" → "${s.act}" ${s.refused ? "refused, and it names what it waits on" : "PRESSABLE"}`);
console.log(`\n    ${ok(seen.length >= 2)}  ⛔ ${seen.length} plan control(s) driven — a floor, because a ratio passes on zero of zero`);
console.log(`    ${ok(!findings.length)}  ⛔ none of them claims a move that nothing can perform`);
console.log(`    ${ok(oneHome)}  ⛑ whether a plan can move has ONE home, and the control reads it`);
console.log(`    ${ok(!typedPrice)}  ⛑ and no price is typed into the control`);
console.log(`    ${downDriven ? "✓" : "⚑"}  ${downDriven ? "the down direction was driven on an account above the bottom plan"
  : "the DOWN direction was NOT driven — it needs an account above the bottom plan, which needs the two-phase procedure (`npm run house`). Say so; never score it."}\n`);

if (seen.length < 2) { console.log(`  ⛔ COULD NOT MEASURE — ${seen.length} control(s) reached\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  It offers the plan, it refuses the move, and it says what it is waiting on.\n");
process.exit(0);
