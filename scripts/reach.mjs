/* ─── ROUND 15 · §M9 · CAN THE FOUNDER GET THERE BY CLICKING ─────────────────

   > **"Twice the signed-in account could not reach the feature that had just
   > been built — the founder drives one account, and a feature he cannot reach
   > from it is a feature he has not got."**

   ⛔ IT HAS NOW HAPPENED FOUR TIMES, WHICH IS WHY IT IS A GATE AND NOT A NOTE.
   `§AK`'s attachment reach control: `ines` had no attachments, so the only
   mechanism in that line was unreachable in the running product. `§AL`'s view
   bar: every seeded bar was inside her record, so the feature did nothing on
   the one account anybody can drive. `§M5`'s criterion binding: her held jobs
   all missed the minority roll. Each was found by walking the product by hand
   AFTER building it, and each would have shipped.

   ⛔ WHAT THIS CHECKS, AND IT IS DELIBERATELY NARROW. Not "does the feature
   exist" — `npm run spec` asks that. **Can a person starting at `/` with no
   typed URL, no edited seed and no second account arrive at it by clicking?**
   Every target below names a surface and the thing that must be ON it, and the
   walk is breadth-first through real anchors from the home page.

   ⚑ A FEATURE REACHABLE ONLY BY SOMEBODY WHO KNOWS IT IS THERE IS NOT SHIPPED.
   That is the whole rule, and the depth limit is the teeth: three clicks. Past
   that a member is not navigating, they are searching.

     node scripts/reach.mjs           every target
     node scripts/reach.mjs --map     print what is reachable in three clicks
*/
import { chromium } from "playwright";

const BASE = "http://localhost:3300";
const DEPTH = 3;

/* ⛔ EACH TARGET IS A THING A PERSON CAN SEE, not a route. A route that renders
   with the feature absent is exactly the failure this gate exists for — three
   of the four historical misses were "the page is there and the feature is not
   on it for this account". */
const TARGETS = [
  { what: "the profile split — both halves named", find: () => document.querySelectorAll(".half").length >= 2 },
  { what: "Pantara Life named as a half", find: () => /Pantara Life/.test(document.body.innerText) && !!document.querySelector(".half") },
  { what: "an attachment you own, with its reach as a control", find: () => !!document.querySelector(".att-walk") },
  { what: "a job barred by a view bar", find: () => !!document.querySelector(".bw-barred") },
  { what: "the swipe format switch", find: () => [...document.querySelectorAll(".fmt-opt")].some((e) => e.textContent.trim() === "Swipe") },
  { what: "money locked until a named criterion", find: () => /Locked until:/.test(document.body.innerText) },
  { what: "a criterion that states what it releases", find: () => !!document.querySelector(".wl-pays") },
  { what: "an escrow stating its lock as a figure", find: () => /£[\d,]+ locked|Everything released/.test(document.body.innerText) },
  { what: "a release naming its cause", find: () => /Released on: /.test(document.body.innerText) },
  { what: "the company tree", find: () => !!document.querySelector(".ctree-row") },
  { what: "earlier work, drawn unlike confirmed work", find: () => !!document.querySelector(".pr-spine") },
  { what: "the Scribe in a call", find: () => !!document.querySelector(".scribe") },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

/* breadth-first through the anchors a person can actually see. Same-origin,
   no query-only links beyond the first hop, and never the log-out door. */
const seen = new Set(["/welcome"]);
const found = new Map();
let frontier = ["/"];
const visited = [];

for (let depth = 0; depth <= DEPTH && frontier.length; depth++) {
  const next = new Set();
  for (const route of frontier) {
    if (seen.has(route)) continue;
    seen.add(route);
    try {
      await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(260);
    } catch { continue; }
    visited.push(route);

    for (const t of TARGETS) {
      if (found.has(t.what)) continue;
      let hit = false;
      try { hit = await page.evaluate(t.find); } catch { hit = false; }
      if (hit) found.set(t.what, { route, depth });
    }

    if (depth === DEPTH) continue;
    const links = await page.evaluate(() => [...document.querySelectorAll("a[href^='/']")]
      .filter((a) => a.getBoundingClientRect().width > 0)
      .map((a) => a.getAttribute("href")));
    for (const l of links) {
      const clean = l.split("#")[0];
      if (!clean || seen.has(clean)) continue;
      next.add(clean);
    }
  }
  frontier = [...next];
}
await browser.close();

if (process.argv.includes("--map")) {
  console.log(`\n  ${visited.length} surfaces reachable in ${DEPTH} clicks from /\n`);
  for (const v of visited) console.log(`    ${v}`);
  console.log("");
  process.exit(0);
}

const missing = TARGETS.filter((t) => !found.has(t.what));

console.log(`\n  REACH — from \`/\`, ${DEPTH} clicks, one account, no typed URL`);
console.log(`          ${found.size} of ${TARGETS.length} found across ${visited.length} surfaces\n`);
for (const t of TARGETS) {
  const f = found.get(t.what);
  console.log(`    ${f ? "✓" : "✗"}  ${t.what.padEnd(46)} ${f ? `${f.route} · ${f.depth} click${f.depth === 1 ? "" : "s"}` : "NOT REACHABLE"}`);
}
console.log("");

if (!missing.length) process.exit(0);
console.log(`  ⛔ ${missing.length} cannot be reached by clicking from the signed-in account.`);
console.log("  A feature reachable only by somebody who knows it is there is not shipped.\n");
process.exit(1);
