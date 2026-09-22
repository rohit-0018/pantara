/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ⛔ TWO GATES SHARE THIS NAME AND THEY CHECK DIFFERENT THINGS.
   **`atrest.mjs` (this file) pauses every animation AT TIME ZERO** and fails
   anything invisible or collapsed in that frame — the frame a reader sees while
   an `animation-delay` runs under a `backwards` fill.
   **`at-rest.mjs` (the other one) reads the SETTLED frame** — figures against
   the record, empty coloured blocks, horizontal overflow, and a no-JavaScript
   pass. ⚑ ROUND 19 · S4: until this round only THIS one was in `walk`, and the
   other was red with four classes of fault. **Both are in the chain now.**
   They are not renamed because four closed ledgers name them as they are, and
   a closed file is read for its method, never edited. */
/* ⛔ ROUND 9V · V-H1's PROOF, AND IT IS A GATE.
   Standing rule 1 says every surface is complete at rest. The mechanism that
   broke it four times in one day was a keyframe whose `from` frame hides, under
   a `backwards` fill, painted for the whole of `animation-delay`. This drives
   every route with animations PAUSED AT TIME ZERO — which is exactly the frame
   a reader sees while a delay runs — and fails any element that is invisible
   or collapsed in it.

   `npm run atrest`, and it is part of `walk`. */
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 300, label: "atrest", every: 20 });

/* ⛔ ROUND 19 · S8 · THE TYPED LIST IS GONE. It is derived from the route
   tree on every run — `scripts/_screens.mjs` — and a pattern it cannot load
   is a FAILURE, never a silent omission. **The old list is not kept here as
   a comment: a dead list in a comment is the stale fact this repo removes,
   and git holds it.** */
const ROUTES = requireEveryScreen("AT REST (first frame)").map(({ route }) => route);

const browser = await chromium.launch();
const bad = [];
for (const route of ROUTES) {
  B.spend(route);
  const page = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();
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
  /* ⛔ ROUND 10 · §AN · WAIT FOR THE LOADING BOUNDARY, AND THIS GATE WAS
     SILENTLY MEASURING THE WRONG THING THE MOMENT THE LOADER GAINED AN
     ANIMATION. `loading.tsx` renders before the page does. This script freezes
     every animation at its `from` frame, so the boundary can never clear on its
     own — and once the new loader's mark had a keyframe, all ninety-six
     findings on twenty-four routes were the loader's four cells and NOT ONE was
     a page. A gate reporting a hundred faults and checking nothing is worse
     than a gate that is switched off, because it looks like it is working.

     So: wait for `.ld` to go before judging what is behind it. The boundary
     itself is not exempt — it is judged on its own terms below, where its job
     is being mid-animation and the page's job is being finished. */
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 })
    .catch(() => bad.push({ route, a: "loading", op: 0, sx: 0, sy: 0, t: "boundary never cleared", c: ".ld" }));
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
