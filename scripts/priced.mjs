/* ─── ROUND 40 · N3 · NO SCREEN THAT ASKS FOR MONEY QUOTES A FIGURE THAT IS
       NOT THE MEMBER'S OWN ───────────────────────────────────────────────────

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "No invented figures on a screen that asks for money."**
   > *He was offered "allowed if labelled as illustrative" and rejected it.*
   > ⛒ **Beta moves REAL money by his own standing ruling, which is what makes
   > this different from copy.**

   ⛔ **THE TEST IS THE SOURCE, NOT THE SIZE.** *A figure computed from the
   member's own record is fine at any magnitude, and the plan LIMITS — `CAPS` —
   are numbers the platform issues to the reader, which the round's one
   distinction says are legitimately theirs.* **What is refused is a quantity
   read off other people's rows and quoted as what the plan is worth.**

   ⚑ **AND THE PRICE TABLE IS EXPLICITLY OUT OF SCOPE — real prices are real.**
   *`PRICE_OF` is derived here rather than typed, so the day a price changes
   this gate does not start failing on it.*

   ⛔ **THE STRUCTURAL HALF IS THE ONE THAT LASTS.** *`BRIEF-40`'s trap: the
   Clerk's three counts were `.length` on CONTENT ARRAYS, so a test written
   against "members with no sign-in row" passes them green and leaves the exact
   string he killed on screen.* **So this also reads the source and fails any of
   these routes that passes `behind=` to `HouseGate` at all** — the prop exists
   to put figures on a paywall, and on these routes there is no figure that
   belongs there.

     npm run priced             · npm run priced -- --selftest                */
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

/* ─── ① THE SCREENS THAT STATE A PRICE OR ROUTE TO A PLAN ───────────────── */
/* ⚑ A surface that only METERS CREDITS — the Studio and the Analyst — is not
   in scope here; it is `N1`'s, and the brief says so. */
const PAID = ["/premium", "/clerk", "/seo", "/flows", "/invites", "/workroom", "/call/:one"];

/* ⛔ THE REAL PRICES, DERIVED FROM THE ONE PRICE TABLE. *Typing "£48" here
   would make this gate go red the day he changes a price, which is the gate
   describing itself rather than the product.* */
const PRICING = readFileSync("src/lib/pricing.ts", "utf8");
const REAL = [...PRICING.matchAll(/label: "(£[\d,]+) a month"/g)].map((m) => m[1]);
const CREDITS = [...PRICING.matchAll(/credits: (\d+)/g)].map((m) => m[1]);

const B = budget({ seconds: 360, label: "priced", every: 20 });
const browser = await chromium.launch();
const findings = [];
let read = 0;

try {
  const c = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 2400 } });
  await ctx.addCookies([...c]);
  const page = await ctx.newPage();
  const settle = async (u) => {
    await page.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 20000 }).catch(() => {});
    let t = "";
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(700); t = await page.evaluate(() => document.body.innerText || ""); if (t.length > 500) break; }
    return t;
  };

  /* ⛔ THE CALL IS DERIVED FROM THE PRODUCT, NEVER TYPED. *`ROUND-39` paid for
     this: a brief named an open job and the live product read it "Taken".* */
  let oneCall = null;
  await settle("/workroom");
  const calls = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/call/"]')].map((a) => a.getAttribute("href")))]);
  oneCall = calls[0] ?? "/call/call-15";

  for (const pattern of PAID) {
    const u = pattern === "/call:one" ? oneCall : pattern.replace("/call/:one", oneCall);
    B.spend(u);
    const t = await settle(u);
    if (t.length < 300) { findings.push(`⛔ ${u} rendered ${t.length} characters — nothing here was checked`); continue; }
    read++;
    if (SELFTEST) await page.evaluate(() => {
      const s = document.createElement("p");
      s.textContent = "Operator adds 48 open-job slots. At £38,200, the median settled rate across these fields, that is £1,833,600 of work you could have open at once.";
      document.body.appendChild(s);
    });
    const text = await page.evaluate(() => document.body.innerText || "");

    /* ⛔ EVERY MONEY FIGURE ON THE PAGE, AND EVERY ONE MUST BE A REAL PRICE OR
       ZERO. *Zero is the member's own: a fresh account has no money anywhere.* */
    for (const m of text.matchAll(/£[\d][\d,.]*[km]?/gi)) {
      const f = m[0];
      if (REAL.includes(f) || /^£0$/.test(f)) continue;
      findings.push(`⛔ ${u} — a money figure that is neither a real price nor the member's own: ${f}`);
    }
    /* ⛒ AND THE SENTENCE THAT MULTIPLIED A MEDIAN INTO A TOTAL. */
    if (/median settled rate|of work you could have open/i.test(text))
      findings.push(`⛔ ${u} — it still computes what the plan is worth out of other people's settlements`);
  }
} catch (e) {
  findings.push(`⛔ the drive could not be completed: ${String(e).split("\n")[0].slice(0, 120)}`);
} finally { await browser.close(); }

/* ─── ② AND THE STRUCTURAL HALF, WHICH A RENDER CANNOT SEE ──────────────── */
/* *A count off a content array survives any test written against member rows.* */
const SRC = { "/premium": "src/app/premium/page.tsx", "/clerk": "src/app/clerk/page.tsx",
  "/seo": "src/app/seo/page.tsx", "/flows": "src/app/flows/page.tsx", "/invites": "src/app/invites/page.tsx" };
for (const [route, file] of Object.entries(SRC)) {
  const src = readFileSync(file, "utf8");
  if (/behind=\{\[/.test(src) && route !== "/invites")
    findings.push(`⛔ ${route} passes \`behind=\` to \`HouseGate\` — the prop exists to put figures on a paywall, and on this route there is no figure that belongs there`);
}
/* ⛑ `/invites` KEEPS ITS TWO, AND THE EXEMPTION IS NAMED RATHER THAN SILENT.
   *"1 token per cohort" and "0 accounts a withdrawn one makes" are RULES stated
   as figures — they do not change if every invented member is removed from the
   record, which is the brief's own test.* */

const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  PRICED — what a screen that asks for money is allowed to quote\n`);
console.log(`    ${ok(read >= PAID.length)}  ⛔ ${read} of ${PAID.length} screens read as a freshly joined member`);
console.log(`    ${ok(!findings.some((f) => /a money figure/.test(f)))}  ⛔ every money figure on them is a real price (${REAL.join(" · ")}) or the member's own zero`);
console.log(`    ${ok(!findings.some((f) => /computes what the plan is worth/.test(f)))}  ⛔ and none multiplies a median out of other people's settlements`);
console.log(`    ${ok(!findings.some((f) => /passes .behind=/.test(f)))}  ⛑ and no paywall puts a count on its own door — the structural half, which a render cannot see`);
console.log(`    ⚑  the price table is derived, never typed — ${REAL.length} prices, ${CREDITS.length} credit allowances\n`);

if (SELFTEST) {
  if (!findings.length) { console.log("  ⛔ THE INJURY WAS NOT SEEN — the computed total was put back on every screen and this gate said nothing\n"); process.exit(1); }
  console.log(`  ✓ INJURED AND SEEN — ${findings.length} finding(s)\n${[...new Set(findings)].slice(0, 3).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
if (read < PAID.length) { console.log(`  ⛔ COULD NOT MEASURE — only ${read} of ${PAID.length} screens rendered\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A screen that asks for money quotes his figures, the real price, or nothing.\n");
process.exit(0);
