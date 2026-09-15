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

const BASE = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1]
  : "http://localhost:3300";
const JSON_OUT = process.argv.includes("--json");

const ROUTES = [
  "/life?preview=1", "/seo?preview=1", "/flows?preview=1", "/seo", "/flows", "/clerk?preview=1", "/workroom",
  "/welcome",
  "/record/bea/followers", "/record/bea/following", "/network?m=rooms", "/network?m=growth",
  "/money/owed", "/money/held", "/money/assets", "/money/cascade", "/money/pending", "/consensus/prices", "/consensus/views", "/consensus/limits",
  "/market/for-you", "/market/open", "/market/cut", "/market/quiet", "/market/soon", "/market/barter", "/market/returned", "/market/rooms", "/market/fields",
  "/", "/market", "/market?d=SC", "/brick/PR-0108", "/work", "/record/ines",
  "/record/kasper", "/money", "/wire", "/consensus", "/race", "/race?b=breadth",
  "/network", "/inbox", "/workroom", "/societies", "/society/assurance",
  "/venture/ostium", "/life/ines", "/premium", "/analyst", "/clerk", "/trust",
  "/onboarding",
];
const WIDTHS = [
  { w: 1440, h: 900, name: "1440" },
  { w: 390, h: 844, name: "390" },
];

/* Dimness that IS the resting design. Anything else under 0.9 is a fault. */
const DIM_BY_DESIGN = 0.55;   // deliberate secondary text floor; below this we still
                              // require the element to be non-essential (see rule B)

const failures = [];
const fail = (route, width, rule, detail) =>
  failures.push({ route, width, rule, detail });

const browser = await chromium.launch();
const ctx = await browser.newContext({ reducedMotion: "no-preference" });
/* G — the hardest version of the rule: no JavaScript at all. If a headline or a
   primary action needs a script to become visible, it was never at rest. */
const noJs = await browser.newContext({ javaScriptEnabled: false });

for (const route of ROUTES) {
  /* A — the served HTML itself, before any JavaScript runs at all. */
  const html = await (await fetch(BASE + route)).text();
  const inlineZero = (html.match(/opacity:\s*0(?![.\d])/g) || []).length;
  if (inlineZero > 0)
    fail(route, "html", "A · invisible in the served HTML",
      `${inlineZero} elements carry inline opacity:0 before JS runs`);

  for (const { w, h, name } of WIDTHS) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: w, height: h });
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    /* Deliberately do NOT scroll, hover or click. This is the resting state. */
    await page.waitForTimeout(1400);

    const report = await page.evaluate((DIM) => {
      const out = { faint: [], zeros: [], emptyBlocks: [], clipped: [], overflowX: 0 };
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

        /* C — a figure showing something other than its declared value */
        const declared = el.getAttribute("data-figure");
        if (declared !== null) {
          const shown = own.replace(/[£,\s]/g, "");
          const want = declared.replace(/[£,\s]/g, "");
          if (shown !== want && !shown.endsWith(want))
            out.zeros.push({ text: own.slice(0, 30), want: declared, cls: el.className?.toString?.().slice(0, 50) ?? "" });
        }

        /* D — a coloured block on the first screen with nothing in it */
        const bg = cs.backgroundColor;
        const hasColour = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
        const r = el.getBoundingClientRect();
        const isControl = ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName);
        if (hasColour && !isControl && onFirstScreen(el) && r.width > 180 && r.height > 90) {
          const visibleText = own.length;
          const hasMedia = el.querySelector("svg, img, canvas, video, input, textarea, select");
          if (visibleText === 0 && !hasMedia)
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

if (JSON_OUT) {
  console.log(JSON.stringify(failures, null, 2));
} else {
  const byRule = {};
  for (const f of failures) (byRule[f.rule] ??= []).push(f);
  const rules = Object.keys(byRule).sort();
  if (!failures.length) {
    console.log(`\n  AT REST — ${ROUTES.length} routes × ${WIDTHS.length} widths: clean.\n`);
  } else {
    console.log(`\n  AT REST — ${failures.length} findings across ${ROUTES.length} routes\n`);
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
