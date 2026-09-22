/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─── ROUND 19 · S2 · THE LOOP GATE ──────────────────────────────────────────

   ⛔ **`ROUND-18.md` §⑪.4 WROTE THIS AS A PRINCIPLE AND NOTHING EVER MEASURED
   IT:** *"the Studio is a LOOP and not a destination… every door out leads back
   to a brick with something different true about it. **A workspace whose exits
   all lead away from the work is a report.**"*

   ⚑ **AND THE GATE THAT LOOKS CLOSEST DOES NOT ASK THIS.** `npm run job`'s *way
   onward* check asks whether an object naming a place GOES there — a
   broken-promise check. **It has no opinion about whether the place you land in
   has anything to do with where you came from**, which is the entire question.

   ── WHAT IT DOES ───────────────────────────────────────────────────────────

   Opens a workspace, collects every door its own CONTENT opens — `<main>`, so
   the rail and the topbar are excluded, because those are on all 67 routes and
   are not doors this surface opened — follows each one in a real browser on the
   signed-in account, and asks two questions of where it lands:

     **RETURN** ⛔ *the bar.* Can you get back to the workspace in ONE press?
     **CARRIES** ⚑ *reported, never failed on.* Does the landing page name the
     work itself — the block's code, or one of its bricks'?

   ⛔ **WHY `CARRIES` IS NOT THE BAR, AND THE BRIEF DECIDES IT RATHER THAN ME.**
   `BRIEF-19` S2: *"deleting the doors that leave — a person's record, **the
   market the work sits in**, and the venture above it are all legitimate places
   to go. The row is about the RETURN, not about the exits."* **A market
   filtered to a domain does not carry one project and never could.** A gate
   that failed on it would be asking for the exits to be deleted, which the row
   forbids in the same sentence.

   ⚑ **AND THE RETURN MAY COME FROM THE TOPBAR, WHICH IS WHY THE TWO QUESTIONS
   ARE ASKED OF DIFFERENT PARTS OF THE PAGE.** `components/FromLink.tsx` is the
   one press; `lib/from.ts` is the rule about what a return may point at.       */
import { chromium } from "playwright";
import "./_ts.mjs";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 600, label: "loop", every: 20 });

const SELFTEST = process.argv.includes("--selftest");

const { BLOCKS, VENTURES, BRICKS } = await import("../src/lib/seed.ts");
const { blockRoll } = await import("../src/lib/blocks.ts");

/* ⛔ THE WORKSPACES ARE DERIVED, NEVER TYPED. `BRIEF-19` S8 is a whole row
   about typed screen lists, and a gate written this round is not going to add
   the ninth. Three projects and one venture: the busiest, one with nothing
   waiting on you, and one that has closed — so the walk covers the branch that
   offers acts AND the branch that offers none. */
const byOpen = BLOCKS
  .map((b) => ({ b, r: blockRoll(b.id) }))
  .filter((x) => x.r)
  .map((x) => ({ id: x.b.id, open: x.r.bricks.filter((k) => !["settled", "verified", "expired", "returned"].includes(k.state)).length }))
  .sort((a, z) => z.open - a.open);
const closed = byOpen.filter((x) => x.open === 0)[0];
const WORKSPACES = [
  `/block/${byOpen[0].id}`,
  `/block/${byOpen[Math.floor(byOpen.length / 2)].id}`,
  ...(closed ? [`/block/${closed.id}`] : []),
  `/venture/${VENTURES[0].id}`,
];

const codesFor = (home) => {
  const id = home.split("/")[2];
  if (home.startsWith("/block/")) {
    const r = blockRoll(id);
    return { id, codes: r ? r.bricks.map((b) => b.code) : [] };
  }
  return { id, codes: BRICKS.filter((b) => b.venture === id).map((b) => b.code) };
};

const browser = await chromium.launch();
const page = await (await signedIn(browser, { viewport: { width: 1440, height: 1200 } })).newPage();
const settle = async () => {
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(170);
};
const pathOf = (r) => r.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";

let checked = 0, noReturn = [], carries = 0;
const t0 = Date.now();

for (const home of WORKSPACES) {
  B.spend(home);
  const { id, codes } = codesFor(home);
  try { await page.goto(BASE + home, { waitUntil: "domcontentloaded" }); } catch { continue; }
  await settle();

  const doors = await page.evaluate(() => {
    const m = document.querySelector("main") || document.body;
    return [...new Set([...m.querySelectorAll("a[href^='/']")]
      .filter((a) => a.getBoundingClientRect().width > 0)
      .map((a) => a.getAttribute("href")))];
  }).catch(() => []);

  for (const d of doors) {
    if (pathOf(d) === pathOf(home)) continue;   /* a door back to here is not a door out */
    try { await page.goto(BASE + d, { waitUntil: "domcontentloaded" }); } catch { continue; }
    await settle();
    checked++;
    const r = await page.evaluate(({ id, codes, home, bar }) => {
      const m = document.querySelector("main") || document.body;
      const t = m.innerText || "";
      /* ⛔ ONE PRESS BACK, from ANYWHERE visible on the page — the topbar's
         return counts, and so does a link the landing page renders itself
         because the relationship is real. Both are one press. */
      const back = [...document.querySelectorAll("a[href^='/']")]
        .some((a) => a.getAttribute("href").split("#")[0].split("?")[0].replace(/\/$/, "") === home
          && a.getBoundingClientRect().width > 0);
      /* ⚑ CARRIES is asked of the CONTENT only, so the return pill can never
         answer it — otherwise the two questions collapse into one. */
      const carries = t.includes(id) || codes.some((c) => t.includes(c));
      return { back: bar ? false : back, carries };
    }, { id, codes, home: pathOf(home), bar: SELFTEST }).catch(() => ({ back: false, carries: false }));
    if (r.carries) carries++;
    if (!r.back) noReturn.push({ home, d });
  }
}
await browser.close();

const secs = ((Date.now() - t0) / 1000).toFixed(0);
console.log(`\n  LOOP — ${WORKSPACES.length} workspaces · ${checked} content doors followed in a browser · ${secs}s`);
console.log(`         ${checked - noReturn.length} of ${checked} return to the workspace in one press`);
console.log(`         ${carries} of ${checked} land on a page that names the work itself\n`);
for (const w of WORKSPACES) {
  const bad = noReturn.filter((x) => x.home === w);
  console.log(`    ${bad.length ? "✗" : "✓"}  ${w.padEnd(22)} ${bad.length ? `${bad.length} door${bad.length === 1 ? "" : "s"} with no way back` : "every door comes back"}`);
  for (const x of bad) console.log(`         ${x.d}`);
}
console.log("");

if (SELFTEST) {
  /* ⛔ INJURED: the return is refused for every door. The gate must go red and
     name every one of them — a gate that has only ever printed ✓ is
     `ROUND-15`'s eleven unread rules one more time. */
  const ok = noReturn.length === checked && checked > 0;
  console.log(`  SELFTEST — the return was refused on every door: ${noReturn.length} of ${checked} reported with no way back`);
  console.log(`  ${ok ? "✓  the gate fails when the loop is broken." : "⛔  THE GATE DID NOT FAIL ON A BROKEN LOOP."}\n`);
  process.exit(ok ? 0 : 1);
}

if (noReturn.length) {
  console.log(`  ⛔ ${noReturn.length} of ${checked} doors leave the work and cannot get back to it in one press.`);
  console.log("     A workspace whose exits all lead away from the work is a report.\n");
}
process.exit(noReturn.length ? 1 : 0);
