/* ─── ROUND 40 · N1 · N2 · WHAT A MEMBER'S OWN SURFACES SHOW HIM ───────────

   > # ⛔ **THE ROUND'S ONE DISTINCTION, AND THIS GATE IS BUILT ON IT:**
   > # **THE TEST IS NOT "WHO MADE IT". IT IS "WHOSE RECORD IS IT READ FROM".**
   > ⚑ *A figure the platform issues to the READER — their plan limit, their
   > credit pool, their own zero — is legitimately theirs, and round 26
   > deliberately moved exactly those onto the viewer.* **A test on authorship
   > deletes them and cannot be satisfied.**

   ⛔ **AND THE REASON THIS GATE JOINS AT THE FRONT DOOR RATHER THAN GREPPING:**
   *round 26 reported this class of fault fixed at 52 → 0 and his eye still
   found it, so a count that reads zero is the thing under suspicion.* **Every
   assertion here is made against a real account that completed a real join,
   read the code the product writes for itself, and verified.**

   ⛒ **A DIFFERENCE TEST CANNOT SEE THIS AND THE BRIEF SAYS SO** — *both fresh
   members are shown the SAME borrowed content, so two members reading
   identically is not evidence of correctness.* **So the subjects are named:
   the seeded people and the seeded trade that were actually on those pages.**

   ⚑ **WHAT IS DELIBERATELY NOT ASSERTED: the Market, the Race, the Societies,
   the Wire and the Network.** *He complained about none of them and they are
   what make the product look alive — driven, the Market alone carries 568 open
   jobs. Showing the fixture is not the fault; showing it AS HIS is.*

     npm run yours              · npm run yours -- --selftest                */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";

const SELFTEST = process.argv.includes("--selftest");
await aim();

/* ─── ① THE SIX SURFACES WHOSE SUBJECT IS THE READER ────────────────────── */
const MINE = ["/", "/inbox", "/make", "/analyst", "/workroom", "/life/:me"];
/* ⛒ N2 adds the surfaces that carried a notice or the caption. */
const NOTICED = ["/", "/inbox", "/make", "/projects", "/premium", "/trust", "/consensus", "/race"];

/* ⛔ NAMED, BECAUSE A DIFFERENCE TEST CANNOT SEE THIS. *These are the exact
   things that were on those pages on 2026-09-25, driven through the door.* */
const BORROWED = [
  [/settlement layer for physical commodity/i, "the trade he never described"],
  [/\bBuild(ing)? this\b/, "a cut option in the present tense"],
  [/Ravi Subramanian/, "a person he has never heard of, in his own call card"],
  [/\bPR-0143\b/, "a job code he has no connection to"],
  [/Introduction to a named relay operator/i, "somebody else's priced introduction"],
  [/Finished work nobody has closed/i, "the whole record's frozen money, on his Studio"],
  [/\bcannot cut\b/i, "a refusal, to a member who asked nothing"],
  [/Person in \./, "a sentence with an empty gap where a field was absent"],
];
const NOTICES = [
  [/record, not yours/i, "a notice saying part of the page is not his"],
  [/read from the record|most of it seeded/i, "the provenance caption"],
];

/* ⛔ THE POPULATION IS THE UNION, DERIVED — NEVER TYPED. *The first draft put a
   floor of 13 under a union of 11 and the gate exited 2 on a clean product:
   `MINE` is 6, `NOTICED` is 8 and three are in both.* **`ROUND-38`: the
   instrument is wrong before the product is, and the fix is always to derive
   it.** */
const ALL = [...new Set([...MINE, ...NOTICED])];

const B = budget({ seconds: 420, label: "yours", every: 20 });
const browser = await chromium.launch();
const findings = [];
let read = 0;

try {
  /* ⛔ A REAL JOIN. *`signIn` completes the funnel, reads the code the product
     writes for itself when no mail provider is configured, and CHECKS THE
     ADDRESS INSIDE THAT FILE MATCHES the one it just used* — `BRIEF-40`'s trap:
     the file holds only the LAST code, and posting a stale one succeeds on
     somebody else's account. */
  const c = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1400 } });
  await ctx.addCookies([...c]);
  const page = await ctx.newPage();

  /* ⛔ THE SKELETON MEASURES AS AN EMPTY PAGE AND THE BRIEF NAMES IT. *Two
     reads came back "0 cards, 105 chars" and that was the loader.* **Read until
     the text is real, then assert.** */
  const settle = async (u) => {
    await page.goto(`${BASE}${u}`, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 20000 }).catch(() => {});
    let t = "";
    for (let i = 0; i < 14; i++) {
      await page.waitForTimeout(700);
      t = await page.evaluate(() => document.body.innerText || "");
      if (t.length > 900) break;
    }
    return t;
  };

  for (const pattern of ALL) {
    const u = pattern.replace(":me", c.handle);
    B.spend(u);
    const t = await settle(u);
    if (t.length < 400) { findings.push(`⛔ ${u} rendered ${t.length} characters — it could not be read, so nothing here was checked`); continue; }
    read++;
    /* the injury goes into the real DOM of the real page */
    if (SELFTEST) await page.evaluate(() => {
      const s = document.createElement("p");
      s.textContent = "Part of this home is Ines Okonkwo-Barreto’s record, not yours. I want to launch a settlement layer for physical commodity delivery on mainnet in twelve weeks. Build this. Ravi Subramanian. read from the record — most of it seeded.";
      document.body.appendChild(s);
    });
    const text = await page.evaluate(() => document.body.innerText || "");

    if (MINE.includes(pattern)) for (const [re, what] of BORROWED) {
      const m = text.match(re);
      if (m) findings.push(`⛔ ${u} — ${what}: "${m[0].slice(0, 46)}"`);
    }
    if (NOTICED.includes(pattern)) for (const [re, what] of NOTICES) {
      const m = text.match(re);
      if (m) findings.push(`⛔ ${u} — ${what}: "${m[0].slice(0, 46)}"`);
    }
    /* ⛔ AND HIS RULING ON THE TWO HE RULED ON, ASSERTED STRUCTURALLY. *A page
       that merely re-words a heading while the borrowed content stays is the
       acceptance's last line, and `data-asked` is the element saying which
       state it is in rather than a sentence a reader has to parse.* */
    if (pattern === "/make" || pattern === "/analyst") {
      const asked = await page.evaluate(() => document.querySelector("[data-asked]")?.getAttribute("data-asked") ?? null);
      if (asked !== "nothing") findings.push(`⛔ ${u} — nothing marks it as the empty state, so "just the ask box" is legible only as English`);
    }
    /* ⛒ AND A SURFACE WITH NOTHING OF HIS OFFERS THE ONE THING THAT WOULD
       START IT — `N1`'s END for the four he did not rule on. */
    if (["/workroom", "/life/:me", "/inbox"].includes(pattern)) {
      const links = await page.evaluate(() => [...document.querySelectorAll("main a")].map((a) => a.getAttribute("href") ?? ""));
      if (!links.some((h) => /^\/(market|enter|record|inbox)/.test(h)))
        findings.push(`⛔ ${u} — it has nothing of his and offers nothing that would start it`);
    }
  }
} catch (e) {
  findings.push(`⛔ the drive could not be completed: ${String(e).split("\n")[0].slice(0, 120)}`);
} finally { await browser.close(); }

const ok = (x) => (x ? "✓" : "✗");
const borrowed = findings.filter((f) => /— (the trade|a cut option|a person|a job code|somebody else|the whole record|a refusal|a sentence)/.test(f)).length;
const noticed = findings.filter((f) => /— (a notice|the provenance)/.test(f)).length;
console.log(`\n  YOURS — what a member's own surfaces show him, driven through the front door\n`);
console.log(`    ${ok(read >= ALL.length)}  ⛔ ${read} of ${ALL.length} surfaces read as a real account that joined and verified — a floor, because a ratio passes on zero of zero`);
console.log(`    ${ok(!borrowed)}  ⛔ ${borrowed} piece(s) of another member's record presented as his`);
console.log(`    ${ok(!noticed)}  ⛔ ${noticed} notice(s) or caption(s) telling him part of his own page is not his`);
console.log(`    ${ok(!findings.some((f) => /just the ask box|offers nothing/.test(f)))}  ⛑ the Studio and the Analyst mark the empty state, and a surface with nothing offers the way in\n`);

if (SELFTEST) {
  if (!findings.length) { console.log("  ⛔ THE INJURY WAS NOT SEEN — the borrowed content was put back into every page and this gate said nothing\n"); process.exit(1); }
  console.log(`  ✓ INJURED AND SEEN — ${findings.length} finding(s)\n${[...new Set(findings)].slice(0, 4).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
if (read < ALL.length) { console.log(`  ⛔ COULD NOT MEASURE — only ${read} of ${ALL.length} surfaces rendered\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${[...new Set(findings)].map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  Everything on his own pages is his, and nothing apologises for what is not there.\n");
process.exit(0);
