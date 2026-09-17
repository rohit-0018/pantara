/* ⛔ ROUND 9V · V-H1's PROOF, AND IT IS A GATE.
   Standing rule 1 says every surface is complete at rest. The mechanism that
   broke it four times in one day was a keyframe whose `from` frame hides, under
   a `backwards` fill, painted for the whole of `animation-delay`. This drives
   every route with animations PAUSED AT TIME ZERO — which is exactly the frame
   a reader sees while a delay runs — and fails any element that is invisible
   or collapsed in it.

   `npm run atrest`, and it is part of `walk`. */
import { chromium } from "playwright";
const BASE = "http://localhost:3300";
const ROUTES = ["/", "/market", "/market/soon", "/market/barter", "/wire", "/work", "/inbox",
  "/money", "/seo", "/flows", "/brick/PR-0108", "/record/ines", "/network", "/race",
  "/consensus", "/societies", "/trust", "/premium", "/life/ines", "/welcome", "/clerk",
  "/make", "/workroom", "/analyst", "/onboarding", "/pair/lucia"];

const browser = await chromium.launch();
const bad = [];
for (const route of ROUTES) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  /* ⛔ HOW THIS TEST WORKS, AND THE FIRST VERSION OF IT WAS WRONG.
     Pausing at frame zero holds the `from` frame whatever the fill mode is, so
     it condemned every no-fill animation in the product along with the guilty
     ones — six false positives on the dials. What a reader actually sees before
     an animation starts is the element's OWN COMPUTED STYLE, unless
     `backwards`/`both` overrides it with the `from` frame. So: push every delay
     far into the future and let nothing run. The frame that paints is then
     exactly the frame a delay holds, and the fill mode is the only thing that
     decides what is in it. ⚑ §6e.4 — verify a second way. */
  await page.addInitScript(() => {
    const css = "*, *::before, *::after { animation-delay: 9999s !important; }";
    document.addEventListener("DOMContentLoaded", () => {
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    });
  });
  await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(120);
  const found = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      if (cs.animationName === "none") continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const op = parseFloat(cs.opacity);
      const t = cs.transform;
      /* ⚑ VERIFY A SECOND WAY, §6e.4 — the first version of this read matrix
         components a and d as the scale and reported six false positives on the
         dials, whose `rotate(-135deg)` makes both negative. A 2D scale is the
         LENGTH of the basis vectors, not their first components. */
      const m = t && t !== "none" ? t.match(/matrix\(([-\d.e]+), ([-\d.e]+), ([-\d.e]+), ([-\d.e]+)/) : null;
      const sx = m ? Math.hypot(parseFloat(m[1]), parseFloat(m[2])) : 1;
      const sy = m ? Math.hypot(parseFloat(m[3]), parseFloat(m[4])) : 1;
      /* ⛔ AND THE THIRD WAY A `from` FRAME HIDES, which the first version of
         this missed entirely: a stroke fully offset is a stroke that is not
         drawn. The dials and the line charts are figures made of one path. */
      const len = parseFloat(cs.strokeDasharray) || 0;
      const off = Math.abs(parseFloat(cs.strokeDashoffset) || 0);
      const undrawn = len > 0 && off >= len * 0.95;
      if (op < 0.6 || sx < 0.05 || sy < 0.05 || undrawn) {
        out.push({ a: cs.animationName, op, sx: +sx.toFixed(3), sy: +sy.toFixed(3), undrawn,
          t: (el.textContent || "").trim().slice(0, 24), c: String(el.className).slice(0, 28) });
      }
    }
    return { here: location.pathname, title: document.title, out };
  });
  /* ⚑ §6e.1 · the address alone does not catch a stale DOM — check the title too */
  if (!found.title) bad.push({ route, why: "no title — page did not render" });
  for (const f of found.out) bad.push({ route, ...f });
  await page.close();
}
await browser.close();
if (!bad.length) { console.log(`\n  AT REST — ${ROUTES.length} routes, first frame: nothing hidden.\n`); process.exit(0); }
console.log(`\n  AT REST — ${bad.length} elements hidden on their own first frame\n`);
for (const b of bad.slice(0, 40)) console.log("   ", b.route, "·", b.a, "· op", b.op, "· scale", b.sx + "×" + b.sy, "·", JSON.stringify(b.t), b.c);
console.log("");
process.exit(1);
