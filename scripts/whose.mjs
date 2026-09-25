/* ─── ROUND 37 · N5 · NO MONEY SURFACE SHOWS A MEMBER SOMEBODY ELSE'S MONEY ──

   > # ⛔ **A MEMBER WHO JOINED FIVE MINUTES AGO WAS SHOWN `CP-0577`, £1,034,760, ISSUED BY `esther` AND HELD BY `tomasl` — NEITHER OF WHOM EXISTS — UNDER THE HEADING "The cascade".**
   > *Two call sites, character for character: their own largest settled job
   > `?? the biggest settled job in the entire record`.* **That figure is not
   > the platform's either. It is a third member's.**

   ⛔ **THE ROW SAYS FIND THE SHAPE, NOT THE LINE**, so `cascadeFor()` cannot
   express the fallback and both pages call it. *Patching two `??`s would have
   left the pattern available in 960 lines of money surface.*

   ⚑ **AND THIS IS NOT `N4`.** *That row is "nothing is drawn of an empty set";
   this is "nothing shown is somebody else's". A page can pass one and fail the
   other, which is why the brief made them two rows and why this gate asserts
   ownership rather than emptiness.*

   ⛒ **WHAT IS ALLOWED TO STAND:** *a figure describing the platform or the whole
   record, where a member would answer "that is Pantara's" — the take rate, what
   the market holds.* **What is not is a JOB CODE, which is always somebody's.**

     npm run whose                                                           */
import { chromium } from "playwright";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 300, label: "mine", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* ⛔ EVERY MONEY ROUTE, DERIVED. *A typed list is the fault `N4` ended one row
   earlier, and `/money/[view]` has six views behind one file.* */
const views = [];
(function walk(dir, url) {
  for (const e of readdirSync(dir)) {
    const f = join(dir, e);
    if (statSync(f).isDirectory()) { walk(f, `${url}/${e}`); continue; }
    if (e === "page.tsx") views.push(url || "/");
  }
})("src/app/money", "/money");
/* the views the file itself names — read off the page, never typed */
const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();
const settle = async () => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1200);
};

await p.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
await settle();
const links = [...new Set(await p.locator("main a[href^='/money/']").evaluateAll((els) =>
  els.map((e) => e.getAttribute("href")).filter(Boolean)))];
const routes = [...new Set(["/money", ...links, ...views.filter((v) => !v.includes("["))])];

let checked = 0, said = 0;
const strangers = [];
for (const r of routes) {
  B.spend(r);
  await p.goto(`${BASE}${r}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await settle();
  const t = await p.locator("main").innerText().catch(() => "");
  if (!t) continue;
  checked++;
  /* ⛔ A JOB CODE IS ALWAYS SOMEBODY'S, AND THIS MEMBER HAS NONE. */
  const codes = [...new Set((t.match(/\b[A-Z]{2}-\d{4}\b/g) ?? []))];
  for (const c of codes) strangers.push(`${r} → ${c}`);
  if (await p.locator("[data-empty]").count()) said++;
}
if (strangers.length) findings.push(`⛔ ${strangers.length} job code(s) on the money surfaces of a member who holds and has issued nothing: ${strangers.slice(0, 4).join(" · ")}`);
if (!said) findings.push("⛔ no money surface told them there is nothing in play — the absence has to be stated, once, in words");

await browser.close();
const t = (x) => (x ? "✓" : "✗");
console.log(`\n  WHOSE — ${checked} money surface(s), as @${creds.handle}, who holds nothing and has issued nothing\n`);
console.log(`    ${t(!strangers.length)}  ⛔ not one job code that is not theirs`);
console.log(`    ${t(said > 0)}  ⛔ and the absence is stated in words, on ${said} of them\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  Every figure on a member's money surfaces is their own.\n");
process.exit(0);
