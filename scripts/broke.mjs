/* ─── ROUND 30 · M2 · WHEN SOMETHING BREAKS, THE MEMBER IS STILL IN PANTARA ──

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"driven against a production build
   (`npm run build && npm start`), because the dev overlay masks a boundary —
   force a missing page, a thrown page and a thrown root layout, and read what
   the member sees."*

   > # ⛔ **AND IT MUST BE A BROWSER, NOT `curl`.**
   > *Driven: a thrown page answers **200** and a thrown layout answers **500**,
   > and neither response BODY carries a word of the boundary — React attaches
   > an error boundary on the CLIENT.* **A gate that read the HTML would report
   > that neither boundary exists, which is the false red this repo keeps
   > paying for.**

   ⚑ **IT SAYS WHICH BUILD IT IS LOOKING AT.** *The dev overlay paints its own
   error screen over the boundary, so a green run against `next dev` proves
   nothing — and that is exactly the sentence the row opens with.*

     npm run build && npm start   then:   npm run broke                     */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
await aim();

const B = budget({ seconds: 240, label: "broke", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* ⛔ THE PRODUCTION CHECK IS THE FIRST ASSERTION, NOT A PRECONDITION. *A gate
   that silently measures the wrong build is worse than one that refuses.* */
const probe = await fetch(`${BASE}/throw-probe`).catch(() => null);
const dev = !!probe && /__next_devtools|nextjs-portal|__nextjs/i.test(await probe.text().catch(() => ""));
if (dev) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${BASE} is a DEV server, whose overlay paints over every boundary.\n`
    + "     Run:  npm run build && npm start   then this gate.\n");
  await browser.close();
  process.exit(2);
}

/* ─── ⛔ IT DOES NOT SIGN IN, AND THAT IS A CONSTRAINT RATHER THAN A CHOICE ──
   > # ⛔ **NO GATE THAT SIGNS IN THROUGH THE DOOR CAN RUN AGAINST A PRODUCTION BUILD.**
   > *`lib/db/mail.ts:38` — `shipping()` is `NODE_ENV === "production"`, and in
   > production nothing is sent and the act refuses by name because no provider
   > is configured.* **Driven: `/api/join` answers 200 with a real member id and
   > `.data/last-code.json` is never written, so `_base.mjs`'s `signIn` fails on
   > a stale code from seven minutes earlier.** *It is round 27's design working,
   > and it is why this row's "drive it against a production build" needs every
   > case on a PUBLIC route.*
   ⚑ *The first version signed in and read `That place is inside Pantara` — which
   is `/welcome`'s bounce strip from `N1`, the correct answer to the wrong
   question, because a missing route is not public.* */
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();
const read = async (url, headers) => {
  if (headers) await ctx.setExtraHTTPHeaders(headers);
  await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
  /* the boundary attaches on the client, so wait for it to have done so */
  await page.waitForTimeout(2600);
  if (headers) await ctx.setExtraHTTPHeaders({});
  return (await page.locator("body").innerText().catch(() => "")).replace(/\s+/g, " ");
};

/* ─── ① A MISSING PAGE ────────────────────────────────────────────────────── */
B.spend("a missing page");
const missing = await read(`${BASE}/throw-probe?missing=1`);
const notFoundIsOurs = /Nothing answers to that address/i.test(missing);
const notFoundIsBare = /404: This page could not be found/i.test(missing);
if (!notFoundIsOurs) findings.push(`⛔ a missing page does not render a Pantara page — it reads “${missing.slice(0, 80)}”`);
if (notFoundIsBare) findings.push("⛔ a missing page still serves Next's own bare 404");

/* ─── ② A THROWN PAGE ─────────────────────────────────────────────────────── */
B.spend("a thrown page");
const thrown = await read(`${BASE}/throw-probe?go=1`);
const pageCaught = /Something on this page failed/i.test(thrown);
if (!pageCaught) findings.push(`⛔ a page that throws is not caught by a Pantara boundary — it reads “${thrown.slice(0, 80)}”`);
/* ⛔ AND THE PRODUCT IS STILL AROUND IT. *The row's end: "the member is still in
   Pantara." The rail is rendered by the ROOT LAYOUT, which did not throw.* */
const railSurvived = (await page.locator("aside.rail").count()) > 0;
if (pageCaught && !railSurvived) findings.push("⛔ the page boundary caught it and the rail is gone — the member lost the product, not a page");
/* and it offers the two things this boundary can offer that a 404 cannot */
const canRetry = (await page.locator("button", { hasText: /Try this page again/ }).count()) > 0;
if (pageCaught && !canRetry) findings.push("a thrown page offers no way to try again");

/* ─── ③ A THROWN ROOT LAYOUT ──────────────────────────────────────────────── */
B.spend("a thrown root layout");
const global = await read(`${BASE}/throw-probe`, { "x-pantara-throw": "root" });
const globalCaught = /Something above every page failed/i.test(global);
if (!globalCaught) findings.push(`⛔ a root layout that throws is not caught — it reads “${global.slice(0, 80)}”`);
/* ⚑ AND IT SAYS THE THING A MEMBER NEEDS MOST AT THAT MOMENT */
const saysSafe = /untouched|nothing here writes/i.test(global);
if (globalCaught && !saysSafe) findings.push("the global boundary does not say the member's record is untouched");

await browser.close();

const ok = (b) => (b ? "✓" : "✗");
console.log(`\n  BROKE — three ways in, against a production build\n`);
console.log(`    ${ok(notFoundIsOurs && !notFoundIsBare)}  ⛔ a missing page is a Pantara page, not “404: This page could not be found.”`);
console.log(`    ${ok(pageCaught)}  ⛔ a page that throws is caught`);
console.log(`    ${ok(railSurvived)}  ⛔ and the product is still around it — the rail survived`);
console.log(`    ${ok(canRetry)}  and it offers the one thing a 404 cannot: trying again`);
console.log(`    ${ok(globalCaught)}  ⛔ a root layout that throws is caught`);
console.log(`    ${ok(saysSafe)}  ⚑ and says the record is untouched, which is what a member needs at that moment\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  When something breaks, the member is still in Pantara.\n");
process.exit(0);
