/* ─── ROUND 20B · B2 · FROM THE RAIL TO A PROJECT'S STUDIO ──────────────────

   ⛔ **THE ONE WALK NOTHING MEASURED.** `npm run reach --places` asks whether a
   PLACE has a door and `npm run loop` asks whether a door comes BACK. **Neither
   asks whether a member who wants to look at their own projects can get from
   the rail to one** — and until this round they could not.

   **DRIVEN BEFORE THE ROW: `href="/projects"` appears ZERO times in `src/`.**
   *It serves 200, it is registered in `surfaces.ts`, and round twenty's `W1`
   gave its rail slot to the Workshop.* ⛔ **So the only surviving path to the
   index of your own projects was opening the directory of all 21 places and
   finding it there — not zero paths, one, and it is the one a stranger never
   takes.**

   ── WHAT IT REFUSES TO USE ─────────────────────────────────────────────────

   ⛔ **NO TYPED URL AND NO ALL-PLACES PALETTE.** *The palette is a real door and
   it is not the one being tested: a walk that may open a directory of every
   place in the product proves nothing about whether a path exists.*
   ⚑ **AND THE RAIL STAYS AT SIX — `W1`'s ruling is not reopened.** The walk
   starts at whatever the rail holds and clicks.                              */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
await aim();
import "./_ts.mjs";

const B = budget({ seconds: 240, label: "studio-walk", every: 20 });
const { DEFAULT_RAIL } = await import("../src/lib/rail.ts");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const settle = async () => {
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(220);
};

/* ⛔ THE RAIL IS DERIVED, NEVER TYPED — `lib/rail.ts` is its one home. */
const rail = DEFAULT_RAIL.map((s) => (s === "" ? "/" : `/${s}`));

const links = async () => page.evaluate(() => {
  const m = document.querySelector("main") || document.body;
  return [...new Set([...m.querySelectorAll("a[href^='/']")]
    .filter((a) => a.getBoundingClientRect().width > 0)
    .map((a) => a.getAttribute("href")))];
}).catch(() => []);

const trail = [];
let index = null, studio = null;

/* ① from each rail tile, is the project index one press away? */
outer: for (const r of rail) {
  B.spend(r);
  try { await page.goto(BASE + r, { waitUntil: "domcontentloaded" }); } catch { continue; }
  await settle();
  for (const l of await links()) {
    if (l.split("?")[0].replace(/\/$/, "") === "/projects") { index = { from: r, href: l }; break outer; }
  }
}

/* ② and from the index, is a project's Studio one press further? */
if (index) {
  trail.push(`rail ${index.from}`, `→ ${index.href}`);
  try { await page.goto(BASE + index.href, { waitUntil: "domcontentloaded" }); await settle(); } catch {}
  const to = (await links()).find((l) => /^\/block\//.test(l));
  if (to) {
    trail.push(`→ ${to}`);
    try { await page.goto(BASE + to, { waitUntil: "domcontentloaded" }); await settle(); } catch {}
    /* the Studio is the Gantt and the money — the things he named */
    const has = await page.evaluate(() => ({
      gantt: !!document.querySelector(".gt"),
      money: !!document.querySelector(".st-figs"),
    })).catch(() => ({ gantt: false, money: false }));
    if (has.gantt && has.money) studio = { href: to, ...has };
  }
}

await browser.close();

console.log(`\n  STUDIO WALK — from the rail, no typed URL, no all-places palette`);
console.log(`                the rail holds ${rail.length} tiles: ${rail.join(" ")}\n`);
if (!index) {
  console.log(`    ✗  the project index is not one press from any rail tile\n`);
  console.log(`  ⛔ THERE IS NO PATH FROM "I WANT TO LOOK AT MY PROJECTS" TO LOOKING AT THEM.\n`);
  process.exit(1);
}
console.log(`    ✓  ${trail.join("  ")}`);
if (!studio) {
  console.log(`    ✗  no project on the index opens a Studio carrying the Gantt AND the money\n`);
  process.exit(1);
}
console.log(`    ✓  and it carries the Gantt and the money he named\n`);
process.exit(0);
