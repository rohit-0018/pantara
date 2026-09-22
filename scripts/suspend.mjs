/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─── suspend.mjs — HOW LONG A ROUTE ACTUALLY SUSPENDS ────────────────────────
   ⛔ BRIEF-10 §AN2 asks for an amplitude MEASURED rather than chosen: "derive
   the route-loader duration from how long a route actually suspends — measure
   it, do not choose it."

   It drives a real client-side navigation into every route that has a
   `loading.tsx`, and records how many milliseconds the loading boundary is
   actually MOUNTED. That is the only number that matters: a loader tuned to a
   1.2s ceremony on a boundary that lives 180ms is never seen at all, and one
   tuned to 180ms on a boundary that lives four seconds is a flicker followed by
   a wait.

   Usage:  node scripts/suspend.mjs [--runs 2] [--warm]
   `--warm` visits each route once first, so the second pass measures a route
   whose module graph is already compiled. Report BOTH: cold is what he sees
   after an edit, warm is what he sees all day.
*/
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 300, label: "suspend", every: 20 });

const ROUTES = process.argv.slice(2).filter((a) => a.startsWith("/"));
/* ⛔ ROUND 19 · S8 · the typed list is derived. Arguments still win, so a
   single route can still be driven by hand. */
const routes = ROUTES.length ? ROUTES : requireEveryScreen("SUSPEND").map(({ route }) => route);
const warm = process.argv.includes("--warm");

const browser = await chromium.launch();
const page = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();

/* ⛔ THE BOUNDARY IS SAMPLED PER FRAME, NOT OBSERVED PER MUTATION, AND THE
   FIRST VERSION OF THIS SCRIPT REPORTED 0 OF 20 BECAUSE OF IT.
   A `MutationObserver` callback is batched to the end of a microtask
   checkpoint: if the loading boundary mounts and unmounts inside one task, the
   callback runs ONCE and sees only the final state, so the boundary is invisible
   to it. A requestAnimationFrame loop samples every painted frame, which is
   exactly the resolution a human eye has. It also records the URL at each
   sample, so a navigation that never happened is distinguishable from a
   navigation that never suspended. */
await page.addInitScript(() => {
  window.__ld = { frames: 0, spans: [], url: location.pathname, navAt: 0 };
  let on = false, at = 0;
  const tick = () => {
    window.__ld.frames++;
    if (location.pathname !== window.__ld.url) { window.__ld.url = location.pathname; window.__ld.navAt = performance.now(); }
    const now = !!document.querySelector(".ld, [data-loading]");
    if (now && !on) { on = true; at = performance.now(); }
    else if (!now && on) { on = false; window.__ld.spans.push(Math.round(performance.now() - at)); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

if (warm) {
  for (const r of routes) { await page.goto(BASE + r, { waitUntil: "domcontentloaded" }); }
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
}

const out = [];
for (const r of routes) {
  B.spend(r);
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  await page.evaluate(() => { window.__ld.spans = []; window.__ld.url = location.pathname; window.__ld.navAt = 0; });
  /* a real client-side navigation — an anchor click is what a person does, and
     a full `goto` would never render the loading boundary at all */
  const ok = await page.evaluate((href) => {
    const a = [...document.querySelectorAll("a[href]")].find((x) => x.getAttribute("href") === href);
    if (!a) return false;
    a.click();
    return true;
  }, r);
  if (!ok) { out.push([r, null, "no link to it from /"]); continue; }
  await page.waitForTimeout(6000);
  const ld = await page.evaluate(() => ({ spans: window.__ld.spans, url: location.pathname, navAt: window.__ld.navAt }));
  const note = !ld.url.startsWith(r) ? `did not navigate — still on ${ld.url}`
    : ld.url !== r ? `→ ${ld.url}`
    : ld.spans.length ? "" : "navigated, boundary never mounted";
  out.push([r, ld.spans.length ? Math.max(...ld.spans) : 0, note]);
}
await browser.close();

const hit = out.filter((x) => x[1]).map((x) => x[1]).sort((a, b) => a - b);
const pct = (p) => hit.length ? hit[Math.min(hit.length - 1, Math.floor(hit.length * p))] : 0;

console.log(`\n  HOW LONG THE LOADING BOUNDARY IS MOUNTED — ${warm ? "WARM" : "COLD"}\n`);
for (const [r, ms, note] of out) console.log(`    ${r.padEnd(14)} ${ms === null ? "—" : String(ms).padStart(6) + "ms"}  ${note}`);
console.log(`\n    routes that suspend at all   ${hit.length} of ${out.length}`);
if (hit.length) {
  console.log(`    shortest                     ${hit[0]}ms`);
  console.log(`    median                       ${pct(0.5)}ms`);
  console.log(`    p90                          ${pct(0.9)}ms`);
  console.log(`    longest                      ${hit[hit.length - 1]}ms`);
}
console.log("");
