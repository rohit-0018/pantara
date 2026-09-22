import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ─── flicker.mjs — DOES THE CHROME SURVIVE A NAVIGATION ─────────────────────
   ⛔ THE PROOF FOR `BRIEF-15` §M1, AND IT IS NOT A SCREENSHOT. Mark the rail's DOM node on
   the first page, navigate by CLICKING, and ask whether the SAME node is still
   there. A repaint that looks identical is not a persistence; only identity is.
   Also sample per frame whether a rail exists at all, which is what "the chrome
   vanishes" actually means. */
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => {
  window.__gone = 0; window.__frames = 0;
  const tick = () => { window.__frames++; if (!document.querySelector(".rail")) window.__gone++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
await p.goto(`${BASE}/market`, { waitUntil: "networkidle" });
await p.waitForTimeout(600);
await p.evaluate(() => { document.querySelector(".rail").dataset.marked = "yes"; window.__gone = 0; window.__frames = 0; });
/* a dynamic segment: no loading.tsx of its own, the root boundary catches it */
const href = await p.evaluate(() => document.querySelector('a[href^="/brick/"]')?.getAttribute("href"));
await p.evaluate((h) => document.querySelector(`a[href="${h}"]`)?.click(), href);
await p.waitForTimeout(2500);
const r = await p.evaluate(() => ({
  here: location.pathname,
  same: document.querySelector(".rail")?.dataset.marked === "yes",
  gone: window.__gone, frames: window.__frames,
}));
console.log(`navigated to ${r.here}`);
console.log(`  same rail node survived: ${r.same}`);
console.log(`  frames with NO rail in the DOM: ${r.gone} of ${r.frames}`);
await b.close();
