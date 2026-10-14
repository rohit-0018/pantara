/* ─── ROUND 40 · N4 · THE SENTENCES ON A MEMBER'S OWN PAGES WERE WRITTEN FOR
       THAT MEMBER ─────────────────────────────────────────────────────────────

   ⛔ **HIS OWN RECORD IS TITLED "This is you. The row exists and it is yours"
   AND THEN DESCRIBES HIM IN THE THIRD PERSON THROUGHOUT** — *"Who vouched for
   them", "What they have filled in — Their own words, and nobody checked them",
   "Nobody rates @&lt;him&gt;".*

   > # ⛑ **AND THE HALF THAT MAKES THIS A ROW RATHER THAN A FIND-AND-REPLACE: THOSE LABELS ARE CORRECT WHEN HE IS READING A STRANGER.**
   > *`BRIEF-40`: the fix is copy that knows who is reading — **never a
   > rename**, which breaks the stranger's view.* **So this gate drives BOTH
   > directions and fails either way round.**

   ⚑ **THE SECOND HALF IS THE ONE A CARELESS FIX PASSES.** *A rename makes the
   first list empty and the second list empty too — a gate asserting only the
   absence of the third person would print a perfect score on a product that had
   just started telling strangers "Who vouched for you".* **Assert what is
   there, never that something is not** — `ROUND-32`'s rule.

   ⛒ **AND THE CLIENT TAB STICKS ON ITS SKELETON, WHICH MEASURES AS AN EMPTY
   PAGE.** *`BRIEF-40` names it: two reads came back "0 cards, 105 chars" and
   that was the loader.* **Read until the text is in the thousands.**

     npm run addressed         · npm run addressed -- --selftest              */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

/* ⛔ THE PAIRS, SO NEITHER SIDE CAN BE SATISFIED BY DELETING THE OTHER. */
const PAIRS = [
  [/Who vouched for them/, /Who vouched for you/, "who vouched"],
  [/What they have filled in/, /What you have filled in/, "what is filled in"],
  [/Their own words, and nobody checked them/, /Your own words, and nobody checked them/, "whose words they are"],
  [/Work other people accepted(?! from you)/, /accepted from you/, "work other people accepted"],
  [/What they paid for/, /What you paid for/, "what was paid for"],
  [/Nobody rates (?!you)/, /Nobody rates you/, "who nobody rates"],
];
/* ⛒ AND A SENTENCE WITH A HOLE IN IT, WHICH IS THE ROW'S SECOND CLAUSE. */
const GAP = /\bin \.|\s{2}\.|:\s*\.$/m;

const B = budget({ seconds: 300, label: "addressed", every: 20 });
const browser = await chromium.launch();
const findings = [];
let mineLen = 0, theirsLen = 0;

try {
  const c = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1800 } });
  await ctx.addCookies([...c]);
  const page = await ctx.newPage();
  const settle = async (u) => {
    await page.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    let t = "";
    for (let i = 0; i < 16; i++) { await page.waitForTimeout(700); t = await page.evaluate(() => document.body.innerText || ""); if (t.length > 1200) break; }
    return t;
  };

  /* ─── ① HIS OWN RECORD, WHICH MUST ADDRESS HIM ──────────────────────────── */
  B.spend("my own record");
  let mine = await settle(`/record/${c.handle}`);
  if (SELFTEST) mine += "\nWho vouched for them\nWhat they have filled in\nTheir own words, and nobody checked them\nNobody rates @somebody\nPerson in .";
  mineLen = mine.length;
  if (mineLen < 1200) findings.push(`⛔ the member's own record rendered ${mineLen} characters — that is the skeleton, and nothing here was checked`);
  else {
    for (const [third, second, what] of PAIRS) {
      if (third.test(mine)) findings.push(`⛔ his own record talks about him in the third person — ${what}`);
      if (!second.test(mine)) findings.push(`⛔ his own record never says ${what} in the second person, so the pair is half-built`);
    }
    if (GAP.test(mine)) findings.push("⛔ a rendered sentence on his own record has an empty gap where a field was absent");
  }

  /* ─── ② AND A STRANGER'S, WHICH MUST STILL ADDRESS A STRANGER ───────────── */
  /* ⛔ THE SUBJECT IS DERIVED FROM THE PRODUCT. *A typed handle is a stale fact
     by construction — `ROUND-39` paid for that twice.* */
  B.spend("an invented member's record");
  await settle("/network");
  const others = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/record/"]')].map((a) => a.getAttribute("href")))]);
  /* ⛔ AND NOT HIS OWN. *Driven 2026-09-25: `/network` links to the reader's own
     record among the rest, so the first match WAS his — and the gate then
     reported six findings about a page that was correct, which is the
     instrument describing itself.* `ROUND-19` §③. */
  const theirs = others.find((h) => h && !h.includes("/followers") && !h.endsWith(`/record/${c.handle}`)) ?? "/record/ines";
  let other = await settle(theirs);
  if (SELFTEST) other += "\nWho vouched for you\nWhat you have filled in\nYour own words, and nobody checked them\nNobody rates you";
  theirsLen = other.length;
  if (theirsLen < 1200) findings.push(`⛔ ${theirs} rendered ${theirsLen} characters — that is the skeleton`);
  else {
    let kept = 0;
    for (const [third, second, what] of PAIRS) {
      if (second.test(other)) findings.push(`⛔ ${theirs} addresses the reader as its owner — ${what}. A rename breaks the stranger's view, which is what this half exists to catch`);
      if (third.test(other)) kept++;
    }
    /* ⛑ A FLOOR UNDER THE DENOMINATOR — `ROUND-32`: a ratio passes on zero of zero. */
    if (kept < 4) findings.push(`⛔ only ${kept} of ${PAIRS.length} labels still speak about a stranger on ${theirs} — the third-person copy has been renamed away rather than paired`);
  }
} catch (e) {
  findings.push(`⛔ the drive could not be completed: ${String(e).split("\n")[0].slice(0, 120)}`);
} finally { await browser.close(); }

const ok = (x) => (x ? "✓" : "✗");
console.log(`\n  ADDRESSED — who the sentences on a record are written for\n`);
console.log(`    ${ok(mineLen >= 1200 && theirsLen >= 1200)}  ⛔ both records read past the skeleton — ${mineLen} and ${theirsLen} characters`);
console.log(`    ${ok(!findings.some((f) => /third person/.test(f)))}  ⛔ his own record addresses him, in all ${PAIRS.length} places it used to describe him`);
console.log(`    ${ok(!findings.some((f) => /addresses the reader as its owner|renamed away/.test(f)))}  ⛑ and a stranger's still speaks about a stranger — the half a rename would break`);
console.log(`    ${ok(!findings.some((f) => /empty gap/.test(f)))}  ⛒ no rendered sentence has a hole where a field was absent\n`);

if (SELFTEST) {
  if (!findings.length) { console.log("  ⛔ THE INJURY WAS NOT SEEN — both wrong forms were put on both records and this gate said nothing\n"); process.exit(1); }
  console.log(`  ✓ INJURED AND SEEN — ${findings.length} finding(s)\n${[...new Set(findings)].slice(0, 4).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
if (mineLen < 1200 || theirsLen < 1200) { console.log("  ⛔ COULD NOT MEASURE — a record came back as its loading skeleton\n"); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  His own record is written to him, and a stranger's is still written about a stranger.\n");
process.exit(0);
