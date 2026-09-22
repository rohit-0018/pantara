/* ⛔ TWO GATES SHARE THIS NAME AND THEY CHECK DIFFERENT THINGS.
   **`at-rest.mjs` (this file) reads the SETTLED frame** — figures against the
   record, empty coloured blocks, horizontal overflow, and a no-JavaScript pass.
   **`atrest.mjs` (the other one) pauses every animation AT TIME ZERO** and
   fails anything invisible in that frame. ⚑ ROUND 19 · S4: this file was
   OUTSIDE `walk` and red with four classes of fault while the round it should
   have judged closed green. **Both are in the chain now.** */
/* ─────────────────────────────────────────────────────────────────────────────
   AT REST — the standing proof.

   Every surface must be complete, legible and correct before any scroll, hover,
   click or observer fires. A screenshot proves one page once; this proves all of
   them every time.

   Checks, per route, at 1440 and 390, with nothing scrolled and no interaction:
     A. served HTML carries no inline opacity:0
     B. no visible text sits under 0.9 opacity unless dimness is its resting design
     C. no figure shows its animation start value (a lone 0 where the record is not 0)
     D. no coloured block on the first screen is empty of content
     E. nothing overflows the viewport horizontally
     F. no element is clipped to zero height while holding text
     G. with JavaScript disabled, every heading and action on the first screen is
        still legible

   Usage: node scripts/at-rest.mjs [--base http://localhost:3300] [--json]
   ──────────────────────────────────────────────────────────────────────────── */
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 600, label: "at-rest", every: 20 });

const JSON_OUT = process.argv.includes("--json");

/* ⛔ ROUND 19 · S8 · THE TYPED LIST IS GONE. It is derived from the route
   tree on every run — `scripts/_screens.mjs` — and a pattern it cannot load
   is a FAILURE, never a silent omission. **The old list is not kept here as
   a comment: a dead list in a comment is the stale fact this repo removes,
   and git holds it.** */
const ROUTES = requireEveryScreen("AT REST").map(({ route }) => route);
const WIDTHS = [
  { w: 1440, h: 900, name: "1440" },
  { w: 390, h: 844, name: "390" },
];

/* Dimness that IS the resting design. Anything else under 0.9 is a fault. */
const DIM_BY_DESIGN = 0.55;   // deliberate secondary text floor; below this we still
                              // require the element to be non-essential (see rule B)

const failures = [];
/* ⛔ ROUND 19 · S4 · WHAT THE GATE COULD NOT READ IS PART OF ITS REPORT.
   A rolling digit ladder is not readable as text and this gate now says how
   many it met instead of quietly passing them. **A count of "checked" that
   silently includes things nobody checked is the same defect as a green that
   cannot go red** — which is the row this belongs to. */
/* ⛔ ROUND 19 · S4 · `--selftest` — BECAUSE THIS GATE NOW PRINTS CLEAN AND A
   GREEN THAT HAS NEVER GONE RED IS WORTH NOTHING. Round eighteen's rule: when
   a gate will not fail, injure it. One planted fault per rule, on one route,
   and every one of them must be named. */
const SELFTEST = process.argv.includes("--selftest");
let unread = 0;
/* elements carrying inline opacity:0 in the served chunk — reported, never failed on. See rule A. */
let preHydrationZeros = 0;
const fail = (route, width, rule, detail) =>
  failures.push({ route, width, rule, detail });

const browser = await chromium.launch();
const ctx = await signedIn(browser, { reducedMotion: "no-preference" });
/* G — the hardest version of the rule: no JavaScript at all. If a headline or a
   primary action needs a script to become visible, it was never at rest. */
const noJs = await signedIn(browser, { javaScriptEnabled: false });

for (const route of ROUTES) {
  B.spend(route);
  /* A — the served HTML itself, before any JavaScript runs at all.

     ⛔ ROUND 19 · S4 · **THIS WAS A FINDING AND IT IS A COUNT NOW, because it
     is a strictly blinder version of the check two rules below it.**

     What it does is `match(/opacity:\s*0/)` on the HTML STRING. It cannot tell
     which element, whether anything is on top of it, or whether it is visible
     the moment hydration settles. It reported 10 findings across 6 routes and
     **every one was an entrance animation's initial frame** — four `<rect>`s of
     the door's assembling mark, a ticker's `<ul>`. *This product ships 58
     registered ways of moving; a rule that fires on the first frame of every
     one of them cannot separate a fault from the design.*

     ⚑ AND THE DECIDING DRIVE: **with JavaScript off, all 67 routes render the
     loading shell — "Reading the record".** Every route is a `force-dynamic`
     server component behind a Suspense boundary, so the served HTML is never
     the resting state ANYWHERE. A rule measuring it asks a question with the
     same answer on every surface, which distinguishes nothing.

     ⛔ **RULE `G` ASKS THE SAME QUESTION AND ASKS IT PROPERLY** — a real browser
     with JavaScript disabled, walking every heading, link and button on the
     first screen and multiplying the opacity of every ancestor. **G finds
     nothing. That is the answer, and it is the one worth printing.** */
  const html = await (await fetch(BASE + route)).text();
  const inlineZero = (html.match(/opacity:\s*0(?![.\d])/g) || []).length;
  preHydrationZeros += inlineZero;
  if (false)
    fail(route, "html", "A · invisible in the served HTML",
      `${inlineZero} elements carry inline opacity:0 before JS runs`);

  for (const { w, h, name } of WIDTHS) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: w, height: h });
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    /* ⛔ ROUND 19 · S4 · WAIT FOR REST, DO NOT GUESS AT IT — AND THE LAW FILE
       ALREADY HELD THE NUMBER THAT MAKES THE GUESS WRONG.

       This was a flat `waitForTimeout(1400)`. `CLAUDE.md` §②'s row for
       `scripts/suspend.mjs` records the measured loading boundaries: **220ms
       shortest, 360ms median, 1000ms p90, 1750ms longest** — so the fixed wait
       was SHORTER than the longest boundary in the product, and a route that
       suspends past it is measured while it is still loading.

       ⚑ IT REPORTED `/welcome @390` AS A 390×844 EMPTY INK BLOCK. Driven on an
       idle machine, the door's arrival overlay is gone **641ms** after `goto`
       and the same check run under the gate's own conditions comes back EMPTY.
       The gate was reading the arrival, not the rest.

       **This is the fourth instrument in this repo to have read a loading frame
       by mistake** — `atrest` reported ninety-six of the loader's cells,
       `reach` recorded six routes' titles from a loading frame and then said a
       route it was standing on was unreachable, and `suspend` itself reported
       0 of 20 because a `MutationObserver` batches. `scripts/reach.mjs` carries
       the sentence: *a route that renders in a loading state and is measured
       anyway is the single most reproducible way to build an instrument that
       lies.*

       ⛔ AND THE SETTLE STAYS AT 1400, WHICH IS THE PART I GOT WRONG FIRST.
       Cutting it to 600 on top of the new waits traded one timing artefact for
       another: the ladder count fell 2 → 0 and `/money` reported `−£542k`
       against a record of `−£544k` — **a counter caught mid-count-up, which is
       the exact class this rule exists to find and the exact class the brief
       warned is a hypothesis until you read one.** The boundary waits are the
       repair; the settle was never the bug.

       So: the loader must be gone, the door's arrival must be gone, AND the
       settle the counters need — the ceiling and the wait are two different
       numbers and this now has both. */
    await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => {
      const e = document.querySelector(".door-arrival-ink");
      return !e || e.getBoundingClientRect().height === 0;
    }, null, { timeout: 8000 }).catch(() => {});

    /* ⛔ ROUND 21 · D4 · WAIT FOR THE COUNTERS TO STOP, DO NOT GUESS AT THEM.
       Round twenty replaced a flat wait with boundary waits and kept 1400ms
       for the count-ups — and under `walk`'s load that is not enough: this
       gate reported `/ shows "£38.3k", record says "38.4k"` inside the chain
       and clean standalone. **A settle that is right alone and wrong under
       load is the same guess with a better number.**
       ⚑ So it polls every `[data-figure]` until two consecutive reads match,
       and only then settles. A figure that never stops is a real finding and
       the timeout lets it be reported rather than waited on forever. */
    await page.waitForFunction(() => {
      const now = [...document.querySelectorAll("[data-figure]")]
        .map((e) => (e.innerText || "").trim()).join("|");
      const w = window;
      const same = w.__pantaraFigs === now;
      w.__pantaraFigs = now;
      return same;
    }, null, { timeout: 8000, polling: 250 }).catch(() => {});
    await page.waitForTimeout(400);

    /* ⛔ THE INJURY. Three faults, each shaped like the real thing the rule was
       written for: a coloured box with nothing in it, content wider than the
       viewport, and a figure showing its animation start value. */
    if (SELFTEST) await page.evaluate(() => {
      const m = document.querySelector("main") || document.body;
      const box = document.createElement("div");
      box.setAttribute("style", "position:relative;width:300px;height:120px;background:rgb(27,20,32)");
      m.prepend(box);
      const wide = document.createElement("div");
      wide.setAttribute("style", "width:130vw;height:4px;background:red");
      m.prepend(wide);
      const fig = document.createElement("span");
      fig.setAttribute("data-figure", "216");
      fig.textContent = "0";
      m.prepend(fig);
    });

    const report = await page.evaluate((DIM) => {
      const out = { faint: [], zeros: [], emptyBlocks: [], clipped: [], overflowX: 0, unreadable: []};
      const vh = window.innerHeight, vw = window.innerWidth;

      const effectiveOpacity = (el) => {
        let o = 1, n = el;
        while (n && n instanceof Element) {
          const v = parseFloat(getComputedStyle(n).opacity);
          if (!Number.isNaN(v)) o *= v;
          n = n.parentElement;
        }
        return o;
      };
      const onFirstScreen = (el) => {
        const r = el.getBoundingClientRect();
        return r.top < vh && r.bottom > 0 && r.width > 0 && r.height > 0;
      };

      out.overflowX = Math.max(0, document.documentElement.scrollWidth - vw);

      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        /* An element inside a hidden ancestor is not on the screen at all. */
        if (typeof el.checkVisibility === "function" && !el.checkVisibility()) continue;
        const own = el.textContent?.trim() ?? "";
        const direct = [...el.childNodes]
          .filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();

        /* B — visible text that is faint at rest */
        if (direct.length > 1 && onFirstScreen(el)) {
          const o = effectiveOpacity(el);
          if (o < 0.9) {
            out.faint.push({
              text: direct.slice(0, 70), opacity: Number(o.toFixed(3)),
              tag: el.tagName, cls: el.className?.toString?.().slice(0, 40) ?? "",
              belowDesignFloor: o < DIM,
            });
          }
        }

        /* C — a figure showing something other than its declared value.

           ⛔ ROUND 19 · S4 · THIS CHECK REPORTED 862 FINDINGS AND EVERY ONE OF
           THEM WAS ITS OWN ARTEFACT, and the brief said so before it was read:
           *"a figure mid-count-up is exactly what a gate reading the resting
           frame would see — that class is a HYPOTHESIS until somebody looks at
           one."*

           ⚑ READ ONE. `/welcome`, first `[data-figure]`: **declared `62.9`,
           `innerText` `£62.9m`, and `own` — the element's DIRECT text nodes —
           the empty string.** `components/prim.tsx`'s `Money` renders the
           currency, the figure and the unit as three CHILD spans, so the one
           thing this check read was the one thing that was never there. It
           compared "" against "62.9" on every figure in the product and could
           not have passed on any of them.

           ⛔ SO IT READS WHAT A READER READS, and it still catches the thing it
           was written for: a figure at its animation start value shows `0`, and
           `0` is not `62.9` however the unit is spelled. */
        const declared = el.getAttribute("data-figure");
        if (declared !== null) {
          const unit = (v) => v.replace(/[£$€,\s\u200b]/g, "").replace(/(bn|[km%x])$/i, "");
          const raw = (el.innerText || "").trim();
          const shown = unit(raw);
          const want = unit(declared);
          /* ⛔ A ROLLING DIGIT LADDER CANNOT BE READ AS TEXT, AND THE GATE SAYS
             SO RATHER THAN PASSING. `AnimateNumber` renders one strip of 0-9
             per column and moves the strip; `innerText` returns every digit in
             every column, so "216" reads as forty characters of ladder. **A
             substring test against that matches almost any number, which would
             be worse than not checking** — so the ladder is counted as
             UNREADABLE and reported as a figure the gate could not see.

             ⚑ WHAT IT CAN STILL CHECK IS THE ACCESSIBLE NAME, which is what a
             screen reader is given and what the component asserts the value is.
             A label disagreeing with the record is a real fault and this
             catches it. */
          const ladder = /^[\u200b\s0-9]+$/.test(raw) && raw.replace(/[^0-9]/g, "").length > 12;
          const aria = el.getAttribute("aria-label");
          if (ladder) {
            out.unreadable.push({ want: declared, aria, cls: el.className?.toString?.().slice(0, 50) ?? "" });
            if (aria !== null && unit(aria) !== want)
              out.zeros.push({ text: `accessible name "${aria}"`, want: declared, cls: el.className?.toString?.().slice(0, 50) ?? "" });
          } else if (want && shown !== want && !shown.endsWith(want)) {
            out.zeros.push({ text: raw.slice(0, 30), want: declared, cls: el.className?.toString?.().slice(0, 50) ?? "" });
          }
        }

        /* D — a coloured block on the first screen with nothing in it */
        const bg = cs.backgroundColor;
        const hasColour = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
        const r = el.getBoundingClientRect();
        const isControl = ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName);
        if (hasColour && !isControl && onFirstScreen(el) && r.width > 180 && r.height > 90) {
          const visibleText = own.length;
          const hasMedia = el.querySelector("svg, img, canvas, video, input, textarea, select");
          /* ⛔ ROUND 19 · S4 · A FILL PAINTED BEHIND ITS SIBLING IS NOT AN EMPTY
             BLOCK. Two of this rule's three findings were the Inbox's selected
             row: `<span style="position:absolute; inset:0">` under the row's
             text, which is a SIBLING — so the element's own text is empty and
             the rule could not see the words sitting on top of it. That span is
             round 9V's shared-layout selection and it is doing its job. */
          const cs2 = cs;
          const isFill = cs2.position === "absolute"
            && ((el.parentElement?.innerText || "").trim().length > 0);
          if (visibleText === 0 && !hasMedia && !isFill)
            out.emptyBlocks.push({ w: Math.round(r.width), h: Math.round(r.height), bg, cls: el.className?.toString?.().slice(0, 50) ?? "" });
        }

        /* F — holding text but clipped to nothing */
        if (direct.length > 8 && r.height === 0 && cs.overflow !== "visible")
          out.clipped.push({ text: direct.slice(0, 50) });
      }
      return out;
    }, DIM_BY_DESIGN);

    for (const f of report.faint)
      fail(route, name, "B · faint at rest",
        `opacity ${f.opacity} — "${f.text}"`);
    unread += report.unreadable.length;
    for (const z of report.zeros)
      fail(route, name, "C · figure at its start value",
        `shows "${z.text}", record says "${z.want}"`);
    for (const b of report.emptyBlocks)
      fail(route, name, "D · empty coloured block on the first screen",
        `${b.w}×${b.h} ${b.bg} ${b.cls}`);
    for (const c of report.clipped)
      fail(route, name, "F · text clipped to zero height", c.text);
    if (report.overflowX > 2)
      fail(route, name, "E · horizontal overflow", `${report.overflowX}px past the viewport`);

    await page.close();
  }

  /* G — with scripting off. Judged once every entrance has settled: an arrival
     animation is not a gate, but it must END, and it must end without a script.
     H measures how long the first screen spends unreadable while it does. */
  const bare = await noJs.newPage();
  await bare.setViewportSize({ width: 1440, height: 900 });
  /* "At rest" means after the page has loaded — at domcontentloaded the
     stylesheet may not have applied and there is nothing to wait on yet. */
  await bare.goto(BASE + route, { waitUntil: "load" });
  await bare.waitForTimeout(120);

  const worstWindow = await bare.evaluate(async () => {
    /* Only animations that actually HIDE something count. A stroke drawing
       itself or a bar growing does not make anything unreadable; an opacity
       ramp from zero does. A looping decoration is not an arrival at all. */
    const entrances = document.getAnimations().filter((a) => {
      const t = a.effect?.getComputedTiming?.();
      if (!t || !Number.isFinite(Number(t.activeDuration)) || Number(t.iterations) === Infinity) return false;
      const frames = a.effect.getKeyframes?.() ?? [];
      return frames.some((f) => f.opacity !== undefined && parseFloat(f.opacity) < 0.9);
    });
    let worst = 0;
    for (const a of entrances) {
      const t = a.effect.getComputedTiming();
      const frames = a.effect.getKeyframes();
      /* The window that matters ends when opacity first reaches 0.9, not when
         the whole animation does. */
      const clear = frames.find((f) => f.opacity !== undefined && parseFloat(f.opacity) >= 0.9);
      const frac = clear ? (Number(clear.computedOffset ?? clear.offset ?? 1)) : 1;
      worst = Math.max(worst, (Number(t.delay) || 0) + (Number(t.activeDuration) || 0) * frac);
    }
    await Promise.race([
      Promise.allSettled(entrances.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
    return worst;
  });
  if (worstWindow > 700)
    fail(route, "no-js", "H · first screen unreadable for too long",
      `${Math.round(worstWindow)}ms of entrance before the content settles`);

  const bareReport = await bare.evaluate(() => {
    const vh = window.innerHeight;
    const hidden = [];
    for (const el of document.querySelectorAll("h1, h2, a[href], button")) {
      const r = el.getBoundingClientRect();
      const txt = (el.textContent ?? "").trim();
      if (!txt || r.top > vh || r.bottom < 0 || r.width === 0) continue;
      let o = 1, n = el;
      while (n && n instanceof Element) {
        const v = parseFloat(getComputedStyle(n).opacity);
        if (!Number.isNaN(v)) o *= v;
        n = n.parentElement;
      }
      if (o < 0.9) hidden.push({ txt: txt.slice(0, 50), o: Number(o.toFixed(2)) });
    }
    return hidden;
  });
  for (const h of bareReport)
    fail(route, "no-js", "G · needs JavaScript to become visible", `opacity ${h.o} — "${h.txt}"`);
  await bare.close();
}

await noJs.close();
await browser.close();

if (SELFTEST) {
  const hit = (letter) => failures.some((f) => f.rule.startsWith(letter + " ·"));
  const want = ["C", "D", "E"];
  const missed = want.filter((l) => !hit(l));
  console.log(`\n  SELFTEST — one planted fault per rule, on every route.`);
  for (const l of want) console.log(`    ${hit(l) ? "✓" : "✗"}  rule ${l} fired`);
  console.log(`  ${missed.length ? `⛔  RULES ${missed.join(", ")} DID NOT FIRE ON A PLANTED FAULT.` : "✓  the gate fails when the product is injured."}\n`);
  process.exit(missed.length ? 1 : 0);
}

if (JSON_OUT) {
  console.log(JSON.stringify(failures, null, 2));
} else {
  const byRule = {};
  for (const f of failures) (byRule[f.rule] ??= []).push(f);
  const rules = Object.keys(byRule).sort();
  if (!failures.length) {
    console.log(`\n  AT REST — ${ROUTES.length} routes × ${WIDTHS.length} widths: clean.`);
    console.log(`           ${unread} figure${unread === 1 ? "" : "s"} render as a rolling digit ladder and were checked by accessible name, not by sight.`);
    console.log(`           ${preHydrationZeros} element${preHydrationZeros === 1 ? "" : "s"} carry inline opacity:0 in the served chunk — rule G is the check that matters and it is silent.\n`);
  } else {
    console.log(`\n  AT REST — ${failures.length} findings across ${ROUTES.length} routes`);
    console.log(`           ${unread} figure${unread === 1 ? "" : "s"} render as a rolling digit ladder and were checked by accessible name, not by sight.`);
    console.log(`           ${preHydrationZeros} element${preHydrationZeros === 1 ? "" : "s"} carry inline opacity:0 in the served chunk — rule G is the check that matters and it is silent.\n`);
    for (const r of rules) {
      const items = byRule[r];
      console.log(`  ${r}  (${items.length})`);
      const byRoute = {};
      for (const i of items) (byRoute[`${i.route} @${i.width}`] ??= []).push(i.detail);
      for (const [k, v] of Object.entries(byRoute).slice(0, 14)) {
        console.log(`    ${k}`);
        for (const d of v.slice(0, 3)) console.log(`        ${d}`);
        if (v.length > 3) console.log(`        …and ${v.length - 3} more`);
      }
      if (Object.keys(byRoute).length > 14) console.log(`    …and ${Object.keys(byRoute).length - 14} more routes`);
      console.log("");
    }
  }
}
process.exit(failures.length ? 1 : 0);
