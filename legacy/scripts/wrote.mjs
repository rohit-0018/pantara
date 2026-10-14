/* ─── ROUND 40 · N5 · A RECORD ABOUT AN INVENTED MEMBER SAYS SO ────────────

   > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "Say plainly it was seeded"** — *the record shows the account is example data.*

   ⛑ **THIS IS THE ONE PLACE IN THE ROUND WHERE A PLAIN STATEMENT IS THE FIX
   RATHER THAN AN EXCUSE.** *`N1` and `N2` removed borrowed content because it
   was not the reader's. Here the content genuinely is not a real person's, and
   saying so is the honest answer.*

   ⛔ **AND IT MAY NOT SAY IT WITH THE WORDS `N2` REMOVED.** *He called the
   provenance caption's wording jargon and it came off seven route patterns; the
   brief says it cannot be this row's answer either.* **So the gate fails the
   constant as well as the silence.**

   ⛒ **THE INVENTED MEMBERS STAY — HIS RULING IS THAT THEY REMAIN WHILE IT IS
   BEING BUILT.** *This gate asserts what those records SAY, never that they are
   fewer.* **A drop in their number is itself a finding.**

   ⚑ **WHAT THIS DELIBERATELY DOES NOT ASSERT: the trust figure.** *`BRIEF-40`:
   it is stale immediately after verifying — 0 in the same breath as the
   request, 8 a few navigations later — and a flaky privacy gate is the worst
   kind.*

     npm run wrote             · npm run wrote -- --selftest                  */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

const B = budget({ seconds: 300, label: "wrote", every: 20 });
const browser = await chromium.launch();
const findings = [];
let checked = 0, population = 0;

try {
  const c = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1800 } });
  await ctx.addCookies([...c]);
  const page = await ctx.newPage();
  const settle = async (u) => {
    await page.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    let t = "";
    for (let i = 0; i < 16; i++) { await page.waitForTimeout(700); t = await page.evaluate(() => document.body.innerText || ""); if (t.length > 1500) break; }
    return t;
  };

  /* ⛔ THE SUBJECTS ARE DERIVED FROM THE PRODUCT, NEVER TYPED. *`ROUND-39` paid
     for that twice — a brief named an open job and the live product read it
     "Taken".* **The network is where records link from, and the reader's own is
     excluded because it is the control.** */
  B.spend("finding invented records");
  /* ⛔ NOT `/network`. *Driven 2026-09-25: it is drawn from CONFIRMED WORK only —
   `ROUND-14`'s own ruling — so a freshly joined member reaches ZERO records
   through it and this gate exited 2 on a correct product.* **The Race lists
   members whatever the reader has done**, which is what a population needs. */
  const links = [];
  for (const from of ["/race", "/market/open"]) {
    await settle(from);
    for (const h of await page.evaluate(() => [...document.querySelectorAll('a[href^="/record/"]')].map((a) => a.getAttribute("href"))))
      if (h && !h.includes("/followers") && !h.endsWith(`/record/${c.handle}`) && !links.includes(h)) links.push(h);
    if (links.length >= 5) break;
  }
  population = links.length;
  if (population < 3) findings.push(`⛔ only ${population} other records are reachable from the network — too few to assert anything, and a ratio passes on zero of zero`);

  for (const href of links.slice(0, 5)) {
    B.spend(href);
    let t = await settle(href);
    if (t.length < 1500) { findings.push(`⛔ ${href} rendered ${t.length} characters — that is the loading skeleton, and nothing here was checked`); continue; }
    checked++;
    /* the injury takes the statement away, which is the state this row found */
    const marked = SELFTEST ? null : await page.evaluate(() => document.querySelector("[data-seeded]")?.getAttribute("data-seeded") ?? null);
    if (SELFTEST) t = t.replace(/Pantara wrote this account[\s\S]{0,260}/g, "");

    const says = /Pantara wrote this account/i.test(t) || /example data/i.test(t);
    if (!says) findings.push(`⛔ ${href} does not say on the page that the platform wrote it — his ruling is to say plainly it was seeded`);
    if (marked !== "true") findings.push(`⛔ ${href} carries no \`data-seeded\` — ROUND 37: a check legible only as English is not a check`);
    /* ⛔ AND NOT IN THE WORDS `N2` REMOVED. */
    if (/read from the record|most of it seeded/i.test(t))
      findings.push(`⛔ ${href} says it with the constant N2 removed — he called that wording jargon, and the brief says it cannot be this row's answer either`);
  }

  /* ─── AND THE READER'S OWN RECORD IS THE CONTROL ────────────────────────── */
  /* ⛑ *A statement that appeared on EVERY record would be the round's own fault
     one more time: a notice on a real member's page about a real member.* */
  B.spend("the control — a real member's own record");
  const mine = await settle(`/record/${c.handle}`);
  const mineMark = await page.evaluate(() => document.querySelector("[data-seeded]")?.getAttribute("data-seeded") ?? null);
  if (/Pantara wrote this account/i.test(mine) || mineMark)
    findings.push("⛔ a real member's own record says the platform wrote it — the boundary is the absence of a sign-in credential row, and this member has one");
  if (mine.length < 1200) findings.push(`⛔ the control record rendered ${mine.length} characters, so the comparison proves nothing`);
} catch (e) {
  findings.push(`⛔ the drive could not be completed: ${String(e).split("\n")[0].slice(0, 120)}`);
} finally { await browser.close(); }

const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  WROTE — what a record the platform invented says about itself\n`);
console.log(`    ${ok(checked >= 3)}  ⛔ ${checked} invented records read past the skeleton, of ${population} reachable — a floor under the denominator`);
console.log(`    ${ok(!findings.some((f) => /does not say/.test(f)))}  ⛔ every one says on the page that Pantara wrote it`);
console.log(`    ${ok(!findings.some((f) => /data-seeded/.test(f)))}  ⛑ and is marked structurally, not only in English`);
console.log(`    ${ok(!findings.some((f) => /jargon/.test(f)))}  ⛒ and none says it with the wording he refused`);
console.log(`    ${ok(!findings.some((f) => /a real member's own record/.test(f)))}  ⚑ while a real member's own record says none of it\n`);

if (SELFTEST) {
  if (!findings.length) { console.log("  ⛔ THE INJURY WAS NOT SEEN — the statement was taken off every record and this gate said nothing\n"); process.exit(1); }
  console.log(`  ✓ INJURED AND SEEN — ${findings.length} finding(s)\n${[...new Set(findings)].slice(0, 3).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
if (checked < 3) { console.log(`  ⛔ COULD NOT MEASURE — only ${checked} invented records were read\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A record the platform wrote says so, where a member meets it.\n");
process.exit(0);
