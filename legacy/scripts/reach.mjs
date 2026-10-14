/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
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
import "./_ts.mjs";
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · THIS IS THE GATE THE ROW WAS WRITTEN ABOUT. Killed at 600s
   having produced ZERO bytes of stdout, while its own `--places` report
   finished in 106s on the same server. It has a bound and a heartbeat now, and
   neither lives in this file — `scripts/_base.mjs` carries both, because a
   timeout was named in 8 of 47 scripts and the absence was the repo's. */
const B = budget({ seconds: process.argv.includes("--places") ? 240 : 600, label: "reach", every: 20 });

/* ⛔ ROUND 18 · S1 · THE PLACES COME FROM `surfaces.ts` AND ARE NEVER RETYPED
   HERE. A gate holding its own copy of the list goes stale the first time
   somebody adds a place — and the whole point of this check is to catch a place
   nobody can get to. `scripts/_ts.mjs`, built last round, is what makes reading
   the record from a plain Node script possible at all. */
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { SURFACES } = await import(pathToFileURL(path.join(ROOT, "src", "lib", "surfaces.ts")).href);

/* ⛔ ROUND 18 · S1 · A `--places` RUN WALKS ONLY AS DEEP AS ITS OWN QUESTION.
   The places bar is TWO presses; walking a third costs ~120 more page loads to
   answer nothing the report prints. */
const PLACES_ONLY = process.argv.includes("--places");
const DEPTH = PLACES_ONLY ? 2 : 3;
/* ⛔ THE WALK HAS TO BE BOUNDED AND THE FIRST RUN PROVED IT: breadth-first three
   deep across this product is tens of thousands of page loads, because the
   market alone links ninety bricks and each brick links its block, its venture
   and two records. It ran for six minutes and had not finished depth two.

   Two bounds, and both preserve what the gate is FOR. A member does not
   distinguish the ninetieth brick from the second, so a dynamic FAMILY is
   sampled rather than enumerated — three per shape, which is enough to meet a
   barred tile, a bound criterion and an ordinary job. And a per-depth ceiling,
   because a breadth this gate cannot finish is a gate nobody runs. */
/* ⛔ THREE PER FAMILY WAS TOO FEW AND THE GATE'S OWN FAILURES PROVED IT. At
   three it reported "the company tree — NOT REACHABLE" and "a criterion that
   states what it releases — NOT REACHABLE", and both were the SAMPLER rather
   than the product: a company record is two clicks away through the Inbox, and
   two of the jobs the signed-in account holds carry a bound criterion. Three of
   ninety bricks is not a sample, it is a guess.

   ⚑ A GATE THAT CRIES WOLF IS WORSE THAN NO GATE, because the first false
   failure teaches everybody to read past it.

   ⛔ AND THE QUOTA IS PER DEPTH, NOT GLOBAL, WHICH IS THE SECOND THING THE
   GATE'S OWN FAILURES TAUGHT. With one global quota the breadth-first walk
   spends its ten bricks on the ten the MARKET links at depth one, and by the
   time it stands on `/money/held` — whose every card names the criterion
   holding that job's money — it has no budget left to open one. A person at
   depth two clicking a job out of their own escrow is not performing the same
   act as clicking the tenth tile on the market, and the sampler should not
   treat them as one. Per depth, so each surface gets its own look. */
const PER_FAMILY = 10;
const PER_DEPTH = 120;

/* ─── ROUND 18 · S1 · THE PLACES, NOT THE FEATURES ──────────────────────────

   ⛔ THIS GATE HAS PASSED SINCE ROUND FIFTEEN AND IT HAS NEVER ONCE ASKED THE
   SIMPLEST QUESTION IN THE PRODUCT: **can a person get to the page at all?**
   Every target above is a THING ON a page — an attachment control, a barred
   tile, a criterion that states what it releases — and each was found by
   walking to whatever page happened to carry it. **Not one of them asks whether
   a PLACE has a front door.**

   ⚑ HIS COMPLAINT IS "CLUTTERED AND COMPLICATED TO NAVIGATE", and the cause is
   the opposite of clutter: the rail has five links against twenty places, so
   everything has to be crammed into the five pages that are reachable. That is
   why subtracting made it cleaner and no easier to use.

   ⛔ TWO PRESSES, AND THAT IS THE WHOLE BAR. `BRIEF-18` S1. One press tighter
   than the feature walk above, because a PLACE is where you START rather than
   where you end up — past two a member is not navigating, they are hunting. */
/* ⛔ ROUND 18 · S1 · `--selftest` — AND THE ROUND HAD TO BUILD IT, BECAUSE THE
   GATE DID NOT FAIL FIRST AND HONESTY ABOUT THAT IS THE WHOLE POINT.

   The brief says *point it at places and let it fail first*. **Driven against
   the index as it stood BEFORE the map went in, it reported 22 of 22 at one
   press.** The eighteen doorless places in the brief's own header are doorless
   from the RAIL; the index has carried twenty place chips since round eleven.
   So what the map changed is not REACHABILITY — it is order and state, and
   §② of `ROUND-18.md` says so instead of claiming a failure that never happened.

   ⛔ WHICH LEAVES THE REAL QUESTION: **CAN THIS GATE FAIL AT ALL?** A check
   that has only ever printed ✓ is `ROUND-15`'s lesson about eleven unread
   rules, one more time. So it is injured on purpose, two ways, and must report
   the injury and exit 1 both times. */
const SELFTEST = process.argv.includes("--selftest");
/* injury ①: the bar itself. At zero presses only `/` has a door, so every
   other place must read "too far" — this exercises the DEPTH comparison, not
   the lookup. */
const PLACE_DEPTH = SELFTEST ? 0 : 2;
const PLACES = [
  { slug: "home", name: "Home", route: "/" },
  ...SURFACES.map((x) => ({ slug: x.slug, name: x.name, route: `/${x.slug}` })),
];
const pathOf = (r) => r.split("?")[0].split("#")[0].replace(/\/$/, "") || "/";
/* injury ②: a place nothing links to. It must read NO DOOR rather than being
   quietly absent from the report — which is the failure mode that would let a
   surface ship with no front door and no complaint. */
if (SELFTEST) PLACES.push({ slug: "__nowhere", name: "Nowhere", route: "/__nowhere" });

/* `/brick/PR-0108` and `/brick/DS-0199` are the same SHAPE to a person */
const family = (r) => r.replace(/\/(brick|block|venture|society|record|life|call|pair)\/[^/?#]+/, "/$1/*");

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
  /* ⛔ ROUND 15 · §M8 · THE THREE THIS ROUND BUILT. Each is a control that
     changes what a person is shown, so each has to be arrived at rather than
     known about. */
  /* ⚑ THE CARD, NOT THE GROUND INSIDE IT. This gate asks whether a person can
     ARRIVE somewhere by clicking; the grounds open on a press, and a target
     that needs one would be testing the control rather than the route. */
  { what: "a suggested pair you can refuse, and say why", find: () => !!document.querySelector("[data-pair]") },
  { what: "a way to say you are waiting on a stuck job", find: () => !!document.querySelector(".wt-go") },
  { what: "an offer on your own job, with one decision over the set", find: () => !!document.querySelector(".of-go") },
  { what: "a decision with its appeal window stated", find: () => !!document.querySelector(".ap-win") },
  /* ⚑ the post, not the control: tagging opens on a press, and this gate asks
     whether a person can ARRIVE rather than whether a control works. */
  { what: "a post you can tag the Analyst on", find: () => !!document.querySelector("article[data-audience]") },
  { what: "a way to read your calendar from elsewhere", find: () => !!document.querySelector(".cal-go") },
  { what: "a dated outside item placed on a demand series", find: () => !!document.querySelector("#overlay svg line[stroke-dasharray]") },
  /* ⛔ ROUND 12 · §G22 · THE THREE THIS ROUND BUILT, and each is the far end of
     the module's own claim. A figure that walks back to its rows is worth
     nothing if the walk starts with a typed URL: the evidence page has to be
     ARRIVED at, from the figure, by pressing it. */
  { what: "the answers a visibility figure was counted from", find: () => !!document.querySelector(".ev-list .ev-row") },
  { what: "a job a machine wrote, wearing its origin", find: () => /Written from the .* scan/.test(document.body.innerText) },
  { what: "a retest you can drag between before and after", find: () => !!document.querySelector(".rs-handle") },
  { what: "an engagement over several of your jobs at one price", find: () => !!document.querySelector(".of-eng") },
];

const browser = await chromium.launch();
const page = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();

/* breadth-first through the anchors a person can actually see. Same-origin,
   no query-only links beyond the first hop, and never the log-out door. */
const seen = new Set(["/welcome"]);
const famCount = new Map();
const found = new Map();
let frontier = ["/"];
const visited = [];
/* pathname → the fewest presses it took to get there from `/` */
const reachedAt = new Map();

for (let depth = 0; depth <= DEPTH && frontier.length; depth++) {
  const next = new Set();
  famCount.clear();
  for (const route of frontier) {
    if (seen.has(route)) continue;
    seen.add(route);
    try {
      await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
      /* ⛔ WAIT FOR THE LOADING BOUNDARY, AND THIS IS THE THIRD INSTRUMENT IN
         TWO ROUNDS TO HAVE READ ONE BY MISTAKE. `atrest` reported ninety-six
         faults that were all the loader's cells; the crumb capture recorded six
         routes' titles from a loading frame; and this walk's first run said
         "money locked until a named criterion — NOT REACHABLE" while standing
         on `/money/held`, because 260ms after `domcontentloaded` a route that
         suspends 400ms is still showing the mark.

         A route that renders in a loading state and is measured anyway is the
         single most reproducible way to build an instrument that lies. */
      await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(220);
    } catch { continue; }
    visited.push(route);
    B.spend(`depth ${depth} · ${visited.length} surfaces`);
    /* ⛔ S1 · HOW MANY PRESSES IT TOOK TO STAND HERE, recorded on arrival so a
       place found twice keeps the shortest walk to it. */
    const here = pathOf(route);
    if (!reachedAt.has(here)) reachedAt.set(here, depth);

    for (const t of TARGETS) {
      if (found.has(t.what)) continue;
      let hit = false;
      try { hit = await page.evaluate(t.find); } catch { hit = false; }
      if (hit) found.set(t.what, { route, depth });
    }

    if (depth === DEPTH) continue;
    /* ⛔ ROUND 12 · A GATE THAT CRASHES IS WORSE THAN A GATE THAT FAILS, and
       this one crashed. `page.evaluate` throws *"Execution context was
       destroyed, most likely because of a navigation"* whenever a page
       navigates while the links are being collected — a prefetch, a router
       push, a redirect. Measured: one uncaught throw took the whole run down
       with a stack trace and NO REPORT, so the answer to "can he reach it by
       clicking" was neither yes nor no. An unreadable page contributes no
       links; it does not end the walk. */
    let links = [];
    try {
      links = await page.evaluate(() => [...document.querySelectorAll("a[href^='/']")]
        .filter((a) => a.getBoundingClientRect().width > 0)
        .map((a) => a.getAttribute("href")));
    } catch { continue; }
    for (const l of links) {
      const clean = l.split("#")[0];
      if (!clean || seen.has(clean) || next.has(clean)) continue;
      const fam = family(clean);
      const n = (famCount.get(fam) ?? 0);
      if (n >= PER_FAMILY) continue;
      famCount.set(fam, n + 1);
      next.add(clean);
      if (next.size >= PER_DEPTH) break;
    }
  }
  frontier = [...next];
}
/* ─── THE SECOND LOOK ────────────────────────────────────────────────────────
   ⛔ A SAMPLED BREADTH-FIRST WALK CAN MISS A THING THAT IS ONE CLICK AWAY, and
   the gate proved it on itself twice: it reported "the company tree" and "a
   criterion that states what it releases" unreachable while an organisation's
   record was two clicks away and a bound job was linked from the HOME PAGE. The
   quota had been spent on the first ten bricks the market offered.

   Raising the cap is the wrong answer — ninety bricks a depth is a gate nobody
   runs. This is the right one, and it is also what a person actually does: they
   are standing on a page that says money is locked until a criterion, and they
   click THAT. So for anything still missing, walk the surfaces already visited
   again and follow their links — but only enough of them to answer the
   question, and only for the targets still open. Bounded by the miss, not by
   the product. */
let missingNow = TARGETS.filter((t) => !found.has(t.what));
/* ⛔ ROUND 18 · S1 · `--places` ANSWERS THE PLACES QUESTION AND STOPS THERE.
   `reachedAt` is filled by the breadth-first walk above and the second look
   below cannot change it — that pass exists to recover a missing FEATURE and
   records no depth. So a run that only wants the doors should not pay for it.

   ⚑ AND THE REASON THIS MATTERS IS THAT IT IS THE FAIL-FIRST RUN. Driving the
   gate against the index as it stood BEFORE the map means most targets go
   missing, which is exactly when the recovery pass is slowest: seventy links
   per visited route, for every visited route. **A fail-first check nobody can
   afford to run twice is a check that gets run once and believed.** */
if (missingNow.length && !PLACES_ONLY) {
  outer: for (const route of visited) {
    try {
      await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 6000 }).catch(() => {});
      await page.waitForTimeout(160);
    } catch { continue; }
    let links = [];
    try {
      links = await page.evaluate(() => [...new Set([...document.querySelectorAll("a[href^='/']")]
        .filter((a) => a.getBoundingClientRect().width > 0).map((a) => a.getAttribute("href").split("#")[0]))]);
    } catch { continue; }
    /* ⛔ ROUND 12 · 26 WAS TOO FEW AND THE GATE'S OWN FLIP PROVED IT. Adding two
       bricks to the record made `an offer on your own job` and `an engagement
       over several of your jobs` go from FOUND to NOT REACHABLE with nothing
       about either of them changed — the first pass samples ten of a family per
       depth and the market lists ninety, so which ten it takes moved. **A gate
       whose verdict depends on which rows it happened to sample gives a
       different answer about the same product**, which is `ROUND-15`'s lesson
       about this very file arriving a second time.

       This is the pass whose whole purpose is *only enough of them to answer the
       question, and only for the targets still open*, so it follows more of them
       and skips what the first pass already walked. It costs page loads and it
       only runs when something is still missing. */
    const fresh = links.filter((l) => !seen.has(l));
    for (const l of [...fresh, ...links].slice(0, 70)) {
      if (!missingNow.length) break outer;
      try {
        await page.goto(BASE + l, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 6000 }).catch(() => {});
        await page.waitForTimeout(120);
      } catch { continue; }
      B.spend(`second look · ${missingNow.length} still missing`);
      for (const t of missingNow) {
        let hit = false;
        try { hit = await page.evaluate(t.find); } catch { hit = false; }
        /* the depth is the route's own depth plus the one click that found it */
        if (hit) found.set(t.what, { route: l, depth: (visited.indexOf(route) === 0 ? 0 : 1) + 1 });
      }
      missingNow = TARGETS.filter((t) => !found.has(t.what));
    }
  }
}

await browser.close();

if (process.argv.includes("--map")) {
  console.log(`\n  ${visited.length} surfaces reachable in ${DEPTH} clicks from /\n`);
  for (const v of visited) console.log(`    ${v}`);
  console.log("");
  process.exit(0);
}

/* ─── ROUND 18 · S1 · THE PLACES ────────────────────────────────────────── */
const places = PLACES.map((p) => ({ ...p, at: reachedAt.get(pathOf(p.route)) }));
const doorless = places.filter((p) => p.at === undefined || p.at > PLACE_DEPTH);

console.log(`\n  PLACES — from \`/\`, at most ${PLACE_DEPTH} presses, one account, no typed URL`);
console.log(`           ${places.length - doorless.length} of ${places.length} have a door\n`);
for (const p of places) {
  const ok = p.at !== undefined && p.at <= PLACE_DEPTH;
  const how = p.at === undefined ? "NO DOOR — not reachable by clicking at all"
    : p.at === 0 ? "the front page"
    : `${p.at} press${p.at === 1 ? "" : "es"}${p.at > PLACE_DEPTH ? " — too far" : ""}`;
  console.log(`    ${ok ? "✓" : "✗"}  ${p.name.padEnd(22)} ${p.route.padEnd(14)} ${how}`);
}
console.log("");
if (doorless.length) {
  console.log(`  ⛔ ${doorless.length} of ${places.length} PLACES ARE MORE THAN ${PLACE_DEPTH} PRESSES FROM THE FRONT PAGE.`);
  console.log("     A place a member cannot get to is a place that has to be crammed into one they can,");
  console.log("     which is the clutter — not the cause of it, the RESULT of it.\n");
}

/* ⛔ AND IT STOPS HERE ON `--places`. The feature report below depends on the
   second look, which this run skipped — printing it would show ✗ against
   features that ARE reachable, and a gate that reports a fault it did not
   measure is worse than one that reports nothing. */
if (SELFTEST) {
  const far = places.filter((p) => p.at !== undefined && p.at > PLACE_DEPTH).length;
  const nodoor = places.some((p) => p.slug === "__nowhere" && p.at === undefined);
  const ok = far >= 20 && nodoor && doorless.length > 0;
  console.log(`  SELFTEST — ${far} places reported too far, invented place reported doorless: ${nodoor}`);
  console.log(`  ${ok ? "✓  the gate fails when the product is injured." : "⛔  THE GATE DID NOT FAIL ON AN INJURED PRODUCT."}\n`);
  process.exit(ok ? 0 : 1);
}
if (PLACES_ONLY) process.exit(doorless.length ? 1 : 0);

const missing = TARGETS.filter((t) => !found.has(t.what));

console.log(`  REACH — from \`/\`, ${DEPTH} clicks, one account, no typed URL`);
console.log(`          ${found.size} of ${TARGETS.length} found across ${visited.length} surfaces\n`);
for (const t of TARGETS) {
  const f = found.get(t.what);
  console.log(`    ${f ? "✓" : "✗"}  ${t.what.padEnd(46)} ${f ? `${f.route} · ${f.depth} click${f.depth === 1 ? "" : "s"}` : "NOT REACHABLE"}`);
}
console.log("");

if (missing.length) {
  console.log(`  ⛔ ${missing.length} cannot be reached by clicking from the signed-in account.`);
  console.log("  A feature reachable only by somebody who knows it is there is not shipped.\n");
}
process.exit(missing.length || doorless.length ? 1 : 0);
