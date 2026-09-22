/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─── ROUND 13 · F2 + F3 · THE INSTRUMENT ────────────────────────────────────
   `BRIEF-13.md` F3: word count above the fold must FALL, bordered small objects
   per 100 text nodes must FALL, whitespace share must RISE — and a tab whose
   numbers did not move in those directions is NOT DONE. That is three numbers
   per route, before and after, and it cannot be done by eye.
   F2: a mechanism rendered below the value at which a person can see it is
   DEAD. So the same pass counts what actually moves: keyframes, transitions,
   and elements whose transform or opacity changed between two samples.

     node scripts/measure.mjs /welcome /life            # measure
     node scripts/measure.mjs --save before /welcome    # stamp a baseline
     node scripts/measure.mjs --against before /welcome # and the delta
   ──────────────────────────────────────────────────────────────────────────── */
import { chromium } from "playwright";
/* ⛔ ROUND 19 · S6 · THIS IS AN INSTRUMENT AND IT HAS NO VERDICT TO CARRY, WHICH
   IS A DECISION AND NOT AN OVERSIGHT.

   `S6` asks every callable script to report what it FOUND through its exit
   code. This one reports NUMBERS — words, clutter, whitespace, the amplitude
   triple — and there is no pass and no fail in them. `--against` prints a ✓ or
   a ✗ per metric, and `ROUND-14.md` §⑤ is seven worked examples of a ✗ that was
   the right answer: **a surface whose words rose because the words were the
   point.** A gate that failed on those would be asking for the wrong product.

   ⚑ WHAT IT DOES CARRY IS THE THIRD CODE: aimed at nothing, it exits 2 —
   COULD NOT MEASURE — rather than 1, because a run that never happened is not
   a run that found faults. `scripts/_base.mjs` owns that, once, for all of
   them. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 300, label: "measure", every: 20 });

const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const save = flag("--save"), against = flag("--against");
const routes = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--save" && argv[i - 1] !== "--against");
const DIR = "notes/measure";
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });

const browser = await chromium.launch();
const out = {};

for (const route of routes.length ? routes : ["/welcome"]) {
  B.spend(route);
  const page = await (await signedIn(browser, { viewport: { width: 1440, height: 900 } })).newPage();
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(1400);

  const m = await page.evaluate(() => {
    const FOLD = 900;
    const words = (s) => (s || "").match(/\S+/g)?.length ?? 0;

    /* words above the fold — innerText, because that is what a person reads */
    let aboveFold = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n, textNodes = 0;
    while ((n = walker.nextNode())) {
      const t = n.textContent?.trim();
      if (!t) continue;
      textNodes++;
      const r = n.parentElement?.getBoundingClientRect();
      if (r && r.top < FOLD && r.bottom > 0) aboveFold += words(t);
    }

    /* a BORDERED SMALL OBJECT: a box under 340x220 carrying a visible border or
       a background distinct from its parent. His words were "clutter"; this is
       clutter counted. */
    let bordered = 0, clutter = 0, chartCells = 0, painted = 0, total = 0;
    for (const el of document.querySelectorAll("body *")) {
      if (!el.checkVisibility?.()) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      total++;
      const cs = getComputedStyle(el);
      const small = r.width <= 340 && r.height <= 220;
      const hasBorder = ["Top", "Right", "Bottom", "Left"].some((s) =>
        parseFloat(cs["border" + s + "Width"]) > 0 && cs["border" + s + "Style"] !== "none");
      const pcs = el.parentElement ? getComputedStyle(el.parentElement) : null;
      const hasGround = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== pcs?.backgroundColor;
      if (small && (hasBorder || hasGround)) bordered++;
      /* ⛔ AND A SECOND, TIGHTER COUNT — ADDED RATHER THAN SUBSTITUTED, SO THE
         FIRST ONE'S BEFORE-NUMBERS STAY COMPARABLE FOR THE WHOLE ROUND.
         `borderedPer100` counts any painted box under 340x220, and on
         `/venture` a 44-segment minimap took it from 32.9 to 48.9 — because a
         15x18px colour mark is a painted box. It is not CLUTTER, and clutter is
         what F3 is actually about: *"some tabs which don't need much clutter
         still have clutter"*. A box is clutter when it puts a CONTAINER around
         WORDS. So: the same test, plus it must carry text, plus its short side
         must be at least 24px — which excludes rules, dots, bars and marks and
         keeps every card, chip, pill and panel. */
      const hasText = /\S/.test(el.textContent || "");
      const short = Math.min(r.width, r.height);
      if (small && (hasBorder || hasGround) && hasText && short >= 24) clutter++;
      /* ⛔ A DIAGNOSTIC, NOT A JUDGED METRIC, AND IT IS ADDED RATHER THAN
         SUBSTITUTED SO EVERY BASELINE IN `notes/measure/` STAYS COMPARABLE.
         `clutterPer100` counts a box that puts a container around words, and a
         HEATMAP CELL passes that test: it has a ground, it is small, and it
         holds a number. It is also not clutter — it is one datum in a chart,
         and the ground IS the value. `/consensus` gained a 12 x 13 settlement
         matrix this round and the count read 47 per 100 for it.
         The test is the one thing a regex over the DOM can actually see: a
         chart cell has MANY IDENTICAL SIBLINGS and almost no words. Six or more
         siblings of the same size, and three words or fewer. A grid of cards
         fails the second half; a grid of cells passes both. This is reported
         beside `clutterPer100`, never instead of it, so a reader can subtract
         it themselves and nobody has to trust that I did. */
      if (small && (hasBorder || hasGround) && hasText && short >= 24) {
        const words = (el.textContent || "").trim().split(/\s+/).filter(Boolean).length;
        if (words <= 3 && el.parentElement) {
          let twins = 0;
          for (const sib of el.parentElement.children) {
            if (sib === el) continue;
            const sr = sib.getBoundingClientRect();
            if (Math.abs(sr.width - r.width) <= 2 && Math.abs(sr.height - r.height) <= 2) twins++;
          }
          if (twins >= 5) chartCells++;
        }
      }
      if (hasBorder || hasGround) painted++;
    }

    /* WHITESPACE SHARE — of the first two screens, the share of pixels covered
       by no text node's own box. Sampled on a 12px lattice, which is cheap and
       stable enough to compare two builds of the same page. */
    const H = Math.min(document.documentElement.scrollHeight, 1800), W = innerWidth;
    const boxes = [];
    const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let t2;
    while ((t2 = w2.nextNode())) {
      if (!t2.textContent?.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(t2);
      for (const r of rg.getClientRects()) if (r.width && r.height)
        boxes.push({ x: r.left, y: r.top + scrollY, w: r.width, h: r.height });
    }
    let hit = 0, cells = 0;
    for (let y = 0; y < H; y += 12) for (let x = 0; x < W; x += 12) {
      cells++;
      if (boxes.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) hit++;
    }

    return {
      height: document.documentElement.scrollHeight,
      words: words(document.body.innerText),
      wordsAboveFold: aboveFold,
      textNodes,
      borderedPer100: +(bordered / (textNodes / 100)).toFixed(1),
      clutterPer100: +(clutter / (textNodes / 100)).toFixed(1),
      chartCells,
      whitespaceShare: +(1 - hit / cells).toFixed(3),
      elements: total,
      painted,
    };
  });

  /* F2 · WHAT ACTUALLY MOVES. Two samples of every transform and opacity, one
     second apart with a scroll in between — anything that differs is a
     mechanism that is alive on this route, and the travel is measured in px. */
  const sample = () => page.evaluate(() => {
    const o = {};
    document.querySelectorAll("body *").forEach((el, i) => {
      if (!el.checkVisibility?.()) return;
      const cs = getComputedStyle(el);
      /* ⛔ THE FIRST VERSION READ FOUR PROPERTIES AND MISSED THIS ROUND'S OWN
         MECHANISMS. `TheWay` animates `offsetDistance` (a job travelling a
         path) and `pathLength` (which Motion writes as stroke-dasharray), and
         its stations change `r` and `fill`. Both scrub the full width of the
         viewport, and the instrument reported NO CHANGE. A measurement that
         cannot see the thing being measured is worse than none, because it is
         believed. */
      o[i] = [cs.transform, cs.opacity, cs.filter, cs.clipPath, cs.offsetDistance,
              cs.strokeDasharray, cs.strokeDashoffset, cs.fill, cs.r, cs.backgroundColor].join("|");
    });
    return o;
  });
  const a = await sample();
  await page.evaluate(() => scrollTo({ top: Math.min(1400, document.documentElement.scrollHeight / 3), behavior: "instant" }));
  await page.waitForTimeout(700);
  const b = await sample();
  await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight * 0.66, behavior: "instant" }));
  await page.waitForTimeout(700);
  const c = await sample();
  /* ⛔ THE UNION, NOT THE FIRST SAMPLE'S KEYS — AND THIS UNDERCOUNTED BY AN
     ENTIRE SECTION. Sample `a` is taken at scroll 0 and skips anything not
     visible, so a sticky stage 2,100px down the page was ABSENT from `a` and
     every element in it was therefore never compared. The instrument reported
     25 moving elements on a page whose new centrepiece is a scroll-driven path
     with fifteen. Measure the union of what was visible at ANY sample. */
  let moved = 0;
  const keys = new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(c)]);
  for (const k of keys) if (a[k] !== b[k] || b[k] !== c[k]) moved++;
  m.movedOnScroll = moved;

  /* ⛔ AND A SECOND QUESTION THE SCROLL SAMPLER CANNOT ASK: IS THIS PAGE ALIVE
     WHEN YOU SIT STILL? A live deadline, a ticker, a pulse and a scramble all
     change with TIME rather than with scroll, and `movedOnScroll` reports zero
     for every one of them — which is how a page with a running clock on it can
     measure as dead. Two samples 1.4s apart at the same scroll position, and
     text is compared as well as computed style, because a clock changes a
     string and nothing else. */
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(400);
  const still = () => page.evaluate(() => {
    const o = {};
    document.querySelectorAll("body *").forEach((el, i) => {
      if (!el.checkVisibility?.()) return;
      const cs = getComputedStyle(el);
      /* ⛔ DIRECT TEXT CHILDREN, NOT `textContent`, AND NOT A LEAF TEST.
         The first version only read text from elements with no element
         children, and the live countdown is a `<span>` holding a text node AND
         a nested `<span>` — so the one ticking string on the page was skipped
         and the instrument called a running clock dead. Every element
         contributes the text it OWNS. */
      let own = "";
      for (const n of el.childNodes) if (n.nodeType === 3) own += n.nodeValue;
      o[i] = [cs.transform, cs.opacity, cs.offsetDistance, cs.strokeDasharray, cs.fill, cs.r,
              own.trim().slice(0, 60)].join("|");
    });
    return o;
  });
  const s1 = await still();
  await page.waitForTimeout(1400);
  const s2 = await still();
  let ticking = 0;
  for (const k of new Set([...Object.keys(s1), ...Object.keys(s2)])) if (s1[k] !== s2[k]) ticking++;
  m.aliveAtRest = ticking;

  /* ⛔ AND THE THIRD WAY A PAGE CAN BE ALIVE, WHICH THE FIRST TWO CANNOT SEE.
     A scroll sampler misses a clock and a time sampler misses a filter. The
     largest mechanism this round put on `/block` is a control that removes
     four of six steps and about 1,100px of page — and both other metrics
     report ZERO for it, because nothing moves until somebody presses
     something. So: press the first control on the page that is not navigation
     and count what changes. A tab where clicking the only control on it
     changes nothing is the definition of the dead tab he named. */
  /* ⛔ AND IT HAS TO TRY MORE THAN ONE, BECAUSE THE FIRST CONTROL ON A PAGE IS
     OFTEN THE ONE ALREADY SELECTED. On `/inbox` it pressed "People", which was
     the active lens, and reported the tab as having no working controls at all
     — a tab with forty-two buttons on it. Skip anything already on
     (`aria-pressed`, `aria-current`, `data-on`), then press candidates in turn
     until one of them changes the page, up to three. A control that changes
     nothing is not a finding until every control has been tried. */
  let clicked = 0;
  try {
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(250);
    let pressed = null;
    for (let attempt = 0; attempt < 3 && clicked === 0; attempt++) {
      const before = await still();
      const did = await page.evaluate((skip) => {
        const main = document.querySelector("main") ?? document.body;
        const unsafe = /log ?out|delete|remove|file it|pay|send|issue|report|block/;
        const on = (el) => el.getAttribute("aria-pressed") === "true"
          || el.getAttribute("aria-current") === "true"
          || el.hasAttribute("data-on");
        const tried = new Set(skip);
        const label = (el) => (el.textContent || "").trim().slice(0, 40) || "(unlabelled)";
        for (const el of main.querySelectorAll("button")) {
          if (!el.checkVisibility?.() || el.disabled || on(el)) continue;
          if (unsafe.test(label(el).toLowerCase())) continue;
          if (tried.has(label(el))) continue;
          el.click();
          return label(el);
        }
        for (const el of main.querySelectorAll("a[href]")) {
          if (!el.checkVisibility?.() || on(el)) continue;
          const href = el.getAttribute("href") || "";
          if (!href.includes("?")) continue;
          const u = new URL(href, location.href);
          if (u.pathname !== location.pathname) continue;
          if (unsafe.test(label(el).toLowerCase())) continue;
          const id = `link ${href.slice(0, 40)}`;
          if (tried.has(id)) continue;
          el.click();
          return id;
        }
        return null;
      }, pressed ? [pressed] : []);
      if (!did) break;
      pressed = did;
      await page.waitForTimeout(1400);
      const after = await still();
      for (const k of new Set([...Object.keys(before), ...Object.keys(after)]))
        if (before[k] !== after[k]) clicked++;
      m.clickPressed = did;
    }
  } catch { /* a control that navigates is not a failure of the page */ }
  m.aliveOnClick = clicked;

  m.keyframes = await page.evaluate(() => {
    const names = new Set();
    for (const ss of document.styleSheets) {
      let rules; try { rules = ss.cssRules; } catch { continue; }
      for (const r of rules) if (r.type === CSSRule.KEYFRAMES_RULE) names.add(r.name);
    }
    const used = new Set();
    for (const el of document.querySelectorAll("body *")) {
      const an = getComputedStyle(el).animationName;
      if (an && an !== "none") an.split(",").forEach((x) => used.add(x.trim()));
    }
    return { defined: names.size, inUse: [...used].filter((x) => x !== "none").length };
  });

  out[route] = m;
  await page.close();
}
await browser.close();

const fmt = (v) => typeof v === "object" ? JSON.stringify(v) : String(v);
for (const [route, m] of Object.entries(out)) {
  console.log(`\n  ${route}`);
  const base = against && existsSync(`${DIR}/${against}.json`)
    ? JSON.parse(readFileSync(`${DIR}/${against}.json`, "utf8"))[route] : null;
  const DOWN = ["words", "wordsAboveFold", "borderedPer100", "clutterPer100", "height"];
  const UP = ["whitespaceShare", "movedOnScroll", "aliveAtRest", "aliveOnClick"];
  for (const [k, v] of Object.entries(m)) {
    let d = "";
    if (base && typeof v === "number" && typeof base[k] === "number") {
      const delta = v - base[k];
      const good = DOWN.includes(k) ? delta < 0 : UP.includes(k) ? delta > 0 : null;
      d = `   ${delta >= 0 ? "+" : ""}${+delta.toFixed(3)}${good === null ? "" : good ? "  ✓" : "  ✗"}`;
    }
    console.log(`    ${k.padEnd(18)} ${fmt(v).padStart(10)}${d}`);
  }
}
if (save) {
  const path = `${DIR}/${save}.json`;
  const prev = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
  writeFileSync(path, JSON.stringify({ ...prev, ...out }, null, 2));
  console.log(`\n  saved → ${path}\n`);
}
