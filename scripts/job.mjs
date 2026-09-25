/* ─── ROUND 16 · §① · `npm run job` — DOES THIS SCREEN HAVE A JOB ────────────

   ⛔ THIRTY-SEVEN INSTRUMENTS IN THIS REPO AND NOT ONE ASKED THIS.
   `type` `contrast` `measure` `mechanisms` `voice` `idiolect` `jargon` `vars`
   `atrest` `provenance` `runtimes` `reach` `spec` `walk` — between them they
   measure type on a rung, a contrast floor, words per screen, whitespace share,
   twenty-five ways of moving, four sentence shapes, a token that resolves, a
   first frame that hides nothing, three clicks from the front door, and whether
   the product does what the record says.

   **NOT ONE ASKS WHETHER A SCREEN HAS AN OBVIOUS ACTION, AN ORDER OF
   IMPORTANCE, OR A WAY ONWARD.** That is why every gate is green and his eye
   is not — and why `BRIEF-14` could measure words DOWN and whitespace UP on all
   twenty-seven surfaces while he still said clutter. **Clutter is a QUANTITY
   problem and that round solved it. His is an ORGANISATION problem: a screen
   can hold fewer things, arranged just as badly.**

   ⛔ MEASURED BEFORE A LINE OF THIS WAS WRITTEN, AT 1440, ON 26 SURFACES:
   THIRTEEN HAVE NO PRIMARY-STYLED CONTROL ABOVE THE FOLD AT ALL — the Wire, my
   Record, the Analyst, the Workshop, the Consensus, the Race, the Clerk, the
   Network, the Societies, the Workroom, Trust, a brick, a venture. And `/seo`
   has TWO. That is his sentence — *"functionality is not clear where there
   should be buttons"* — as a number, and it is the first number this repo has
   ever had for it.

   ── THE FOUR QUESTIONS ─────────────────────────────────────────────────────

     J1  ONE PRIMARY ACTION, ABOVE THE FOLD, at 1440 AND at 390. Not zero,
         which is the fault he names; not two, which is the same fault from the
         other side — a screen with four equal buttons has no primary action,
         it has four.
     J2  AN ORDER OF IMPORTANCE. What a stranger sees first, second, third —
         ranked by rendered type size in the first viewport — against what the
         tab is FOR.
     J3  A WAY ONWARD, and ZERO objects that name a place and do not go there.
     J4  EVERY FACT IN ITS RIGHT FORM, and no figure repeated in prose beside
         its own chart.

   ⛔ IT READS `SCREENS.md`, WHICH IS THE SAME MOVE `npm run spec` MADE ON
   `MANIFEST.tsv`. A gate that invents the right answer is a gate arguing with
   itself. The surface DECLARES its job — what it is for, its one primary
   action, its first-second-third, where you go next — and this checks the
   declaration is true of the rendered page. **A surface with no row is a
   finding, not a pass: a blank is not an answer.**

     node scripts/job.mjs                 every surface, both widths
     node scripts/job.mjs --route /market
     node scripts/job.mjs --rows          what SCREENS.md declares, and what is missing
     node scripts/job.mjs --selftest      drive it to fail, before believing a pass
   ──────────────────────────────────────────────────────────────────────────── */
import { readFileSync, existsSync } from "node:fs";
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 600, label: "job", every: 20 });

/* ⛔ THE TWENTY-ONE TABS AND THE SIX IN-BETWEEN PLACES, which is `BRIEF-16` §②'s
   own list. Not `walk`'s sixty-three: a lens of the market is the market with a
   filter on it, and asking it to have its own primary action would be asking
   the same screen the same question nine times. The in-between places are the
   objects a member lands ON from a tab, and they are where "where do I go next"
   is most often unanswered. */
/* ─── ROUND 19 · S8 · THE TYPED LIST IS GONE ─────────────────────────────────

   ⛔ **IT HELD 29 ROUTES. THE TREE SERVES 36 PATTERNS. AND `SCREENS.md` — the
   declaration file this gate checks against — ALSO HELD 29.** *They agreed, and
   their agreement hid every screen they both left out: eight patterns with no
   declared job at all, including `/welcome`, the one page a stranger sees
   first.* **Agreement is not evidence.**

   `scripts/_screens.mjs` derives the population from the route tree on every
   run and **fails on a pattern it cannot load**, so a route added tomorrow is a
   red gate rather than a silent omission. */
const ROUTES = requireEveryScreen("JOB").map(({ pattern, route }) =>
  [route, pattern.replace(/^\//, "").replace(/\/\[[^\]]+\]/g, "").replace(/\//g, "-") || "home"]);
const WIDTHS = [{ w: 1440, h: 900, n: "1440" }, { w: 390, h: 844, n: "390" }];

/* ── SCREENS.md, parsed ───────────────────────────────────────────────────── */
/* One block per surface. `### \`/market\`` opens it and `- **key:** value`
   lines fill it. A list format rather than a table because `first`, `second`
   and `third` are sentences and a markdown table turns a sentence into a
   column nobody can read. */
function rows() {
  if (!existsSync("SCREENS.md")) return {};
  const text = readFileSync("SCREENS.md", "utf8");
  const out = {};
  let cur = null;
  for (const line of text.split("\n")) {
    const head = line.match(/^###\s+`([^`]+)`/);
    if (head) { cur = { route: head[1] }; out[head[1]] = cur; continue; }
    if (!cur) continue;
    const kv = line.match(/^\s*[-*]\s+\*\*([a-z-]+):\*\*\s*(.+?)\s*$/i);
    if (kv) cur[kv[1].toLowerCase()] = kv[2].trim();
  }
  return out;
}

/* ── what the browser measures ────────────────────────────────────────────── */
/* Everything below runs IN THE PAGE. It is one function because the four
   questions all read the same first viewport, and measuring it four times
   would let the answers disagree about where the fold is. */
const READ = () => {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 3 || r.height < 3) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== "hidden" && cs.display !== "none" && Number(cs.opacity) > 0.05;
  };
  const fold = window.innerHeight;
  const above = (el) => {
    const r = el.getBoundingClientRect();
    return r.top < fold && r.bottom > 0;
  };

  /* ── J1 · the primary action ──────────────────────────────────────────────
     PRIMARY IS THE BRAND FILL AND NOTHING ELSE. This product has one loudest
     signal — `#ff4d2e` behind a control — and a signal that means "the thing
     to press here" cannot also mean "one of the things you could press". Ink
     fill is the second tier and is counted separately so a surface leaning on
     it can be seen rather than guessed at. */
  const acts = [...document.querySelectorAll("button, a[href], [role=button], input[type=submit], summary")]
    .filter(vis);
  const bg = (el) => getComputedStyle(el).backgroundColor;
  /* ⛔ THE FILL COUNTS WHEREVER IT IS PAINTED INSIDE THE CONTROL. The Wire's
     composer is a full-width `<button>` with a transparent ground carrying a
     brand-filled `<span>` reading "Say something" — which is what a reader
     sees and presses, and which this gate could not see at all because it read
     the button's own background. A pill inside a button is a pill. */
  /* ⚑ AND THE FILL HAS TO BE BIG ENOUGH TO BE A BUTTON. Counting any
     brand-coloured descendant promoted five rail items on `/wire` — "01 Home",
     "04 25 Inbox" — because a rail item carries a small brand mark. A pill
     inside a button is a pill; a dot inside a link is a dot. The floor is a
     thing with words in it, at least 44 across and 22 high, which is the
     smallest control this product's own tap rule allows. */
  const pill = (c) => {
    const r = c.getBoundingClientRect();
    return r.width >= 44 && r.height >= 22 && (c.textContent || "").trim().length >= 2;
  };
  const paintedBrand = (el) =>
    bg(el) === "rgb(255, 77, 46)" ||
    [...el.querySelectorAll("*")].some((c) => vis(c) && pill(c) && getComputedStyle(c).backgroundColor === "rgb(255, 77, 46)");
  const isBrand = paintedBrand;
  const isInk = (el) => bg(el) === "rgb(27, 20, 32)";
  const label = (el) => (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const brand = acts.filter(isBrand);
  const ink = acts.filter(isInk);
  const primaryAF = brand.filter(above);

  /* ── J2 · the order of importance ─────────────────────────────────────────
     RANKED BY RENDERED TYPE SIZE, because that is what a stranger's eye is
     actually doing. Not by DOM order, which is an authoring decision, and not
     by a weighted score of six properties, which would be a model of attention
     nobody could check. The biggest type in the first viewport is what is seen
     first; where two share a size, the one higher up wins. */
  const texted = [...document.querySelectorAll("h1,h2,h3,h4,p,span,b,strong,div,li,button,a")]
    .filter((el) => {
      if (!vis(el) || !above(el)) return false;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
      return own.length > 1;
    })
    .map((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        text: el.innerText.trim().replace(/\s+/g, " ").slice(0, 60),
        size: parseFloat(cs.fontSize),
        weight: Number(cs.fontWeight) || 400,
        top: Math.round(r.top), left: Math.round(r.left),
      };
    })
    .filter((x) => x.text.length > 1);
  const seen = new Set();
  const ranked = texted
    .sort((a, z) => z.size - a.size || a.top - z.top || a.left - z.left)
    .filter((x) => { const k = x.text.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 6);

  /* ── J3 · objects that name a place and do not go there ───────────────────
     A brick code or a block id rendered as its own whole string.

     ⛔ AND THE TEST IS NOT "IS IT INSIDE SOMETHING CLICKABLE", WHICH THE FIRST
     VERSION ASKED AND WHICH IS THE WRONG QUESTION. It reported 37 dead codes on
     `/market` and every one of them was inside a card that opens — because a
     brick card is a `div.card-link` holding a stretched anchor, not an `<a>`,
     so `closest("a[href]")` finds nothing. Fixing that alone would have made
     the gate pass on the exact fault he pointed at: **the block pill on a
     market card is inside a card that opens THE BRICK.** It is navigable and
     it goes to the wrong place.

     So the test is: the thing you get when you click this object must go to
     THE PLACE THE OBJECT NAMES. Three states, and only the first is clean —
     the href names the code; the href names something else; there is no href
     at all. A code on the page it is already about is exempt: a heading does
     not link to itself. */
  const CODE = /^(?:[A-Z]{2}-\d{4}|BL-\d{4})$/;
  const here = location.pathname;
  const dead = [];
  for (const el of document.querySelectorAll("span, b, i, em, div, li, td")) {
    const t = (el.textContent || "").trim();
    if (!CODE.test(t)) continue;
    if (!vis(el)) continue;
    if ([...el.children].some((c) => (c.textContent || "").trim() === t)) continue;
    if (here.includes(t)) continue;
    /* ⛔ THE QUESTION IS WHERE A CLICK GOES, AND NOTHING ELSE ANSWERS IT.
       Two readings of the DOM were tried and both were wrong in opposite
       directions. "Is there an ancestor anchor" called 37 codes dead on the
       market when the card was meant to open them. "Is it inside a card-link"
       called them all fine — and a real click did NOTHING, because the
       stretched anchor painted underneath the content. On `/work` the same
       markup, written in the other order, worked.

       So it hit-tests: take the centre of the object, ask the browser what is
       on top there, and read the anchor from THAT. It is the only version of
       this question a reader could disagree with, because it is the one they
       perform. */
    const r = el.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2), cy = Math.round(r.top + r.height / 2);
    const inView = cx >= 0 && cy >= 0 && cx < innerWidth && cy < innerHeight;
    const onTop = inView ? document.elementFromPoint(cx, cy) : null;
    /* ⚑ AND OFF-SCREEN OBJECTS NEED A SECOND METHOD, because `elementFromPoint`
       only answers inside the viewport and most of a long page is not. The
       stand-in is the geometry the hit test would have used: every anchor whose
       box CONTAINS this object's box, and of those the last one written, since
       among equal z-indexes the later sibling paints on top. It agrees with the
       hit test wherever both can run — checked on `/work`, whose twenty-seven
       codes sit under a card-wide link that is written after them. */
    /* ⚑ AND THE SMALLEST COVERING ANCHOR, NOT THE LAST ONE WRITTEN. Taking the
       last put a page-wide wrapper — an anchor whose box contains the entire
       document — ahead of the card's own stretch, and every off-screen code
       resolved to `/`. The most specific container is the one a click would
       reach first, so the fallback ranks by area. */
    const covering = [...document.querySelectorAll("a[href]")]
      .map((a) => ({ a, b: a.getBoundingClientRect() }))
      .filter(({ b }) => b.width > 0 && b.height > 0 && b.left <= r.left && b.right >= r.right && b.top <= r.top && b.bottom >= r.bottom)
      .sort((x, z) => x.b.width * x.b.height - z.b.width * z.b.height);
    const anchor = (onTop && onTop.closest("a[href]"))
      || el.closest("a[href]")
      || covering[0]?.a;
    const href = anchor?.getAttribute("href") || "";
    if (href.includes(t)) continue;
    dead.push({ text: t, goes: href || null, top: Math.round(r.top) });
  }

  /* ── J4 · a figure repeated in prose beside its own chart ─────────────────
     Every chart in this product declares what it draws, on a `<figure
     data-draws>` — `charts.tsx` built that for the Consensus's §7 redundancy
     check and nothing has ever run it. The numbers a figure renders are its
     own; a number in the prose of the same block that the figure already
     carries is the figure said twice. */
  const num = (s) => [...String(s).matchAll(/£?\d[\d,]*(?:\.\d+)?/g)]
    .map((m) => m[0].replace(/[£,]/g, ""))
    .filter((n) => Number(n) >= 10);   /* one-digit counts are prose, not figures */
  /* ⛔ AND IT COUNTS MORE THAN THE DECLARED FIGURES, BECAUSE MEASURING FOUND
     THERE IS ALMOST NOTHING TO COUNT. `charts.tsx` built `figure[data-draws]`
     for the Consensus's §7 redundancy check — and across the twenty-seven
     surfaces exactly ONE chart carries it, on `/wire`. A check scoped to that
     attribute would have reported a clean sheet on twenty-six surfaces by
     never looking at them. `Area`, which is the chart this product actually
     uses, announces itself as `role="img"` with a label, so both count. */
  const repeats = [];
  /* ⛔ AND BOTH SIDES OF THIS HAD TO BE NARROWED, BECAUSE THE FIRST RUN
     REPORTED 442. Two false positives, and each teaches the same lesson:

       · `[role="img"][aria-label]` MATCHED THINGS THAT ARE NOT CHARTS. The
         first finding read `"27" draws 27 and the prose says it again` — an
         aria-label that is a bare number, on an element with no drawing in it.
         A chart is a thing that DRAWS: it has an svg with a path, a rect, a
         circle or a line in it, and its label says something.
       · AND A LABEL IS NOT PROSE. A stat tile reading `£418k` over the word
         `settled` is the figure ONCE, in two parts. The fault he named is a
         SENTENCE restating what the picture already showed — "four of four
         house posts stated a figure their own chart drew" — so the prose side
         counts only text long enough to be a sentence.

     A gate that fires four hundred times is a gate nobody reads, and the four
     hundred were mostly its own definition being loose. */
  const drawn = (el) => !!el.querySelector("svg path, svg rect, svg circle, svg line, svg polyline");
  /* ⛔ AND A CHART'S NUMBERS ARE NOT INSIDE THE BOX THAT DRAWS THEM. `Area`
     puts its svg in a `role="img"` div and its axis extremes — "03-21 · low
     £6.1k … high £59.5k · 09-12" — in the wrapper BESIDE it. Reading only the
     drawing box found no figures at all on every chart in the product, so this
     arm reported nothing while measuring nothing. The chart is the drawing
     plus its own labels: one holder, and the prose is what sits outside it. */
  for (const fig of document.querySelectorAll('figure[data-draws], [role="img"][aria-label]')) {
    if (!vis(fig) || !drawn(fig)) continue;
    const says = fig.getAttribute("data-draws") || fig.getAttribute("aria-label") || "";
    if (!/[a-z]{3}/i.test(says)) continue;
    const holder = fig.parentElement || fig;
    const mine = new Set(num(holder.innerText));
    if (!mine.size) continue;
    const block = holder.closest("section, article, [class*=panel]") || holder.parentElement;
    if (!block || block === holder) continue;
    const prose = [...block.querySelectorAll("p, span, li, div")]
      .filter((e) => !holder.contains(e) && !e.contains(holder) && vis(e))
      .map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" ").trim())
      .filter((t) => (t.match(/\S+/g) || []).length >= 6);
    const hit = prose.flatMap(num).filter((n) => mine.has(n));
    if (hit.length) repeats.push({
      draws: says.slice(0, 48),
      again: [...new Set(hit)].slice(0, 4),
    });
  }

  return {
    brand: brand.length, ink: ink.length,
    primaryAF: primaryAF.length,
    primaryLabels: primaryAF.map(label),
    brandLabels: brand.map(label).slice(0, 6),
    inkLabels: ink.filter(above).map(label).slice(0, 6),
    ranked, dead, repeats,
    links: [...document.querySelectorAll("a[href]")].filter(vis).map((a) => a.getAttribute("href")),
  };
};

/* ── run ──────────────────────────────────────────────────────────────────── */
const argv = process.argv.slice(2);
const only = argv.includes("--route") ? argv[argv.indexOf("--route") + 1] : null;
const ROWS = rows();

if (argv.includes("--rows")) {
  const have = Object.keys(ROWS);
  console.log(`\n  SCREENS.md — ${have.length} rows for ${ROUTES.length} surfaces\n`);
  for (const [r] of ROUTES) {
    const row = ROWS[r];
    console.log(`    ${row ? "✓" : "·"}  ${r.padEnd(22)} ${row ? (row.for ?? "").slice(0, 60) : "no row"}`);
  }
  console.log();
  process.exit(0);
}

/* ── driven to fail, before any pass is believed ──────────────────────────── */
/* ⛔ THE SELFTEST MUTATES A LIVE PAGE RATHER THAN A SOURCE FILE, and that is
   the point rather than a convenience. Breaking a component and rebuilding
   tests the plumbing — that the gate ran and reported something. Breaking the
   RENDERED DOM tests the MEASUREMENT: it takes a page this gate has just
   called clean, does to it exactly the four things the four questions forbid,
   and requires all four to fire. A gate that has only ever seen good pages has
   never been shown to distinguish them from bad ones. */
/* ── the survey ───────────────────────────────────────────────────────────── */
/* ⛔ WHAT EACH SURFACE ACTUALLY DOES TODAY, so a `SCREENS.md` row is written
   against the page rather than against a memory of it. It prints the ranked
   first-second-third, what carries the brand fill, and what the loudest
   alternative is where nothing does — which is the whole material for deciding
   whether a row DECLARES the current order or changes it. */
if (argv.includes("--survey")) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.addScriptTag({ content: `window.__READ = ${READ.toString()};` }).catch(() => {});
  for (const [route] of ROUTES) {
    if (only && route !== only) continue;
    await p.goto(BASE + route, { waitUntil: "networkidle" }).catch(() => null);
    await p.waitForTimeout(700);
    const r = await p.evaluate(READ);
    console.log(`\n### \`${route}\``);
    console.log(`    primary above fold : ${r.primaryAF} ${r.primaryLabels.length ? "— " + r.primaryLabels.join(" | ") : ""}`);
    if (!r.primaryAF) console.log(`    brand elsewhere    : ${r.brand} ${r.brandLabels.join(" | ")}`);
    if (!r.primaryAF) console.log(`    loudest above fold : ${r.inkLabels.join(" | ") || "(nothing filled)"}`);
    console.log(`    ranked             : ${r.ranked.slice(0, 4).map((x, i) => `${i + 1}. ${x.text} (${x.size}px)`).join("\n                         ")}`);
    if (r.dead.length) console.log(`    off-target objects : ${r.dead.length}`);
  }
  await b.close();
  process.exit(0);
}

if (argv.includes("--selftest")) {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  /* ⚑ THE HOME PAGE, BECAUSE IT IS THE ONLY SURFACE CARRYING BOTH A DRAWN
     CHART WITH FIGURES AND A PRIMARY ACTION ABOVE THE FOLD — a selftest needs
     a page where all four questions have something to bite on. */
  await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await p.waitForTimeout(900);

  /* ⛔ THE MUTATION AND THE MEASUREMENT HAPPEN IN ONE TURN, AND THE FIRST
     VERSION DID NOT. Breaking the page in one `evaluate` and reading it in the
     next gives React a turn in between: it re-renders the component, rewrites
     the inline style the selftest had just overwritten, and the gate correctly
     reports a primary action that the selftest believes it removed. It read as
     "J1 cannot see" and it was "the page healed". So `READ` is installed in
     the page and called in the same breath as the damage. */
  await p.addScriptTag({ content: `window.__READ = ${READ.toString()};` });
  const before = await p.evaluate(() => window.__READ());
  console.log(`\n  SELFTEST — / as it stands: ${before.primaryAF} primary above the fold, ` +
    `${before.dead.length} place objects off-target, ${before.repeats.length} figures said twice\n`);

  /* ⛔ IT REMOVES THE CONTROL RATHER THAN RECOLOURING IT, AND THAT TOOK THREE
     GOES TO ACCEPT. `background-color: transparent !important`, set inline,
     left the computed value at `rgb(255, 77, 46)` — measured: the inline
     declaration reads back with priority `important` and the computed style
     ignores it, because the fill is being written by a running Motion
     animation and the animation origin outranks every author declaration
     including an inline important one. A selftest cannot out-shout the
     animation and should not try: a screen with no primary action is a screen
     with no primary action ON IT, so the control is taken off the page. */
  const noPrimary = await p.evaluate(() => {
    for (const el of [...document.querySelectorAll("button, a[href], [role=button], summary")]) {
      if (getComputedStyle(el).backgroundColor === "rgb(255, 77, 46)") el.remove();
    }
    return window.__READ();
  });

  const twoPrimary = await p.evaluate(() => {
    const inView = [...document.querySelectorAll("button, a[href]")].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 20 && r.height > 20 && r.top >= 0 && r.top < window.innerHeight - 40;
    });
    for (const el of inView.slice(0, 2)) el.style.setProperty("background-color", "rgb(255, 77, 46)", "important");
    return window.__READ();
  });

  const placed = await p.evaluate(() => {
    const s = document.createElement("span");
    s.textContent = "ZZ-9999";
    document.body.prepend(s);
    return window.__READ();
  });

  const said = await p.evaluate(() => {
    /* ⛔ A NUMBER THE GATE WOULD ACTUALLY COUNT. `num()` keeps figures of ten
       and over, and the first chart on this page opens on the axis label
       `04-04` — so the first version planted "Which is 04", which `num()`
       discards, and reported that J4 could not see a repeat it had never
       made. */
      for (const fig of document.querySelectorAll('figure[data-draws], [role="img"][aria-label]')) {
      const says = fig.getAttribute("data-draws") || fig.getAttribute("aria-label") || "";
      if (!fig.querySelector("svg path, svg rect, svg circle, svg line, svg polyline")) continue;
      if (!/[a-z]{3}/i.test(says)) continue;
      const holder = fig.parentElement;
      if (!holder) continue;
      /* ⛔ THE SAME REGEX THE GATE USES, DECIMAL AND ALL — and this is the
         fourth time in one file that the selftest's own hand was the fault. A
         digits-only pattern took "59" out of the chart's "£59.5k", planted
         "Which is 59", and the gate correctly found no repeat: 59 is not a
         figure that chart draws. A selftest that paraphrases the thing it is
         testing is testing the paraphrase.
         ⚑ And the first attempt at this very note ended the comment early,
         because a regex written into prose contains a star and a slash. */
      const n = [...(holder.innerText || "").matchAll(/£?\d[\d,]*(?:\.\d+)?/g)]
        .map((m) => m[0].replace(/[£,]/g, "")).find((x) => Number(x) >= 10);
      const block = holder.closest("section, article, [class*=panel]") || holder.parentElement;
      if (!n || !block || block === holder) continue;
      const p2 = document.createElement("p");
      p2.textContent = `Which is ${n}, as the chart directly above this sentence already draws.`;
      block.appendChild(p2);
      return { planted: n, read: window.__READ() };
    }
    return { planted: null, read: window.__READ() };
  });

  console.log(`    ⚑ planted “${said.planted ?? "nothing"}” beside a chart · repeats before ${before.repeats.length}, after ${said.read.repeats.length}`);
  const fired = {
    "J1 · no primary action above the fold": noPrimary.primaryAF === 0,
    "J1 · more than one primary action above the fold": twoPrimary.primaryAF > 1,
    "J3 · an object names a place and goes nowhere": placed.dead.some((d) => d.text === "ZZ-9999" && !d.goes),
    "J4 · a figure repeated in prose beside its own chart":
      said.planted ? said.read.repeats.length > before.repeats.length : null,
  };

  let bad = 0;
  for (const [rule, ok] of Object.entries(fired)) {
    /* ⚑ AND A QUESTION THAT COULD NOT BE EXERCISED IS A FAILURE OF THE
       SELFTEST, NEVER A PASS. "Not applicable" in a file whose whole purpose
       is to prove the gate can see is the same sentence as "not checked". */
    if (ok === null) { bad++; console.log(`    ✗  ${rule} — could not be exercised on this route, which is not a pass`); continue; }
    if (!ok) bad++;
    console.log(`    ${ok ? "✓" : "✗"}  ${rule}`);
  }
  console.log(`\n  ${bad === 0 ? "✓ every question fires on a page built to fail it" : `✗ ${bad} did not fire — the gate cannot see what it claims to`}\n`);
  await b.close();
  process.exit(bad === 0 ? 0 : 1);
}


/* ⛔ ROUND 23 · G6 · A DECLARED FACT THAT ANY MEMBER'S ACT CAN MOVE IS DECLARED
   AS A SHAPE, NEVER AS A VALUE.

   > # ⛔ **`/money/held` DECLARED `£346k` AND RENDERED `£2.08m`, AND NOTHING WAS WRONG.**
   > *Round 23 made the product writable. `positionOf(ME).held` is the sum of
   > the protagonist's held jobs, so every take by anybody against a job she
   > issued moves it — and thirty-two of them had.* **A contract that goes red
   > when the product works correctly is worse than no contract**, and a
   > literal figure for a live total is a stale fact the day writes land.

   ⚑ **TWO ROWS USE IT AND BOTH ARE NAMED, not a general loosening:** `/money`
   and `/money/held`, which are the file's only two `positionOf(ME)` totals.
   *`SCREENS.md` still declares the exact words everywhere else, every other
   figure included — those are decided by the generated record alone and a
   member cannot move one.* ⛔ **`/money` was GREEN when this was written and is
   converted anyway**, which is the one place this repo's "drive it before you
   believe it" rule bends: its net is `settled + owed − owing`, and the first
   member to take a job the protagonist issued moves `owing`. *The rule is
   about not inventing a fault; this is the same fault, already driven, one
   line away.* */
const LIVE_SHAPE = {
  "a money figure": (t) => /^[-−]?£[\d.,]+\s*(k|m|bn)?$/i.test(String(t).replace(/\s+/g, " ").trim()),
};

const findings = [];
const add = (route, width, rule, detail) => findings.push({ route, width, rule, detail });

const browser = await chromium.launch();
const ctx = await signedIn(browser, );
const seenRoutes = [];

for (const [route, slug] of ROUTES) {
  B.spend(route);
  if (only && route !== only) continue;
  /* ⛔ ROUND 38 · N5 · THE ROUTE KEY HAD TWO HOMES AND THEY DISAGREED.
     *`_screens.mjs` gives the concrete route WITH its query — `/promises?d=held`
     is the document with more holes in it, and that is deliberate — while
     `SCREENS.md` keys the row on the surface, `/promises`.* **So two rows that
     have existed since round 27 read as "the surface has not declared its
     job", which is the instrument describing itself** — `ROUND-19` §③.
     ⚑ *A row keyed WITH the query still wins, because a query that changes the
     screen deserves its own row; the strip is the fallback, not the rule.* */
  const row = ROWS[route] ?? ROWS[route.split("?")[0]];
  seenRoutes.push({ route, slug, row: !!row });
  if (!row) { add(route, "—", "0 · no row in SCREENS.md", "a blank is not an answer — the surface has not declared its job"); }

  for (const { w, h, n } of WIDTHS) {
    const page = await ctx.newPage();
    await page.setViewportSize({ width: w, height: h });
    const resp = await page.goto(BASE + route, { waitUntil: "networkidle" }).catch(() => null);
    if (!resp || resp.status() >= 400) { add(route, n, "0 · the route did not load", `HTTP ${resp ? resp.status() : "no response"}`); await page.close(); continue; }
    await page.waitForTimeout(700);
    const r = await page.evaluate(READ);

    /* J1 */
    const declared = (row?.primary ?? "").trim();
    const isNone = /^none\b/i.test(declared);
    if (isNone) {
      if (r.primaryAF > 0)
        add(route, n, "J1 · declared no primary action and renders one", `${r.primaryAF}: ${r.primaryLabels.join(", ")}`);
    } else if (r.primaryAF === 0) {
      add(route, n, "J1 · no primary action above the fold",
        r.brand ? `${r.brand} on the page, none in the first screen — ${r.brandLabels.join(", ")}`
                : `nothing carries the brand fill. Loudest above the fold: ${r.inkLabels.join(", ") || "nothing"}`);
    } else if (r.primaryAF > 1) {
      add(route, n, "J1 · more than one primary action above the fold", `${r.primaryAF}: ${r.primaryLabels.join(", ")}`);
    } else if (declared && !r.primaryLabels.some((l) => same(l, declared))) {
      add(route, n, "J1 · the primary action is not the one declared", `declared “${declared}”, rendered “${r.primaryLabels[0]}”`);
    }

    /* J2 — only at 1440, because a 390 column reorders by necessity and the
       ORDER OF IMPORTANCE is a claim about the design, not about the wrap */
    if (n === "1440" && row?.first) {
      const top = r.ranked.map((x) => x.text);
      const live = LIVE_SHAPE[row.first.trim().toLowerCase()];
      const held = live ? top.slice(0, 3).some(live) : top.slice(0, 3).some((t) => same(t, row.first));
      if (!held)
        add(route, n, "J2 · the first thing a stranger sees is not the thing declared",
          `declared “${row.first}”, rendered ${top.slice(0, 3).map((t) => `“${t}”`).join(" → ")}`);
    }

    /* J3 */
    if (r.dead.length) {
      const nowhere = r.dead.filter((d) => !d.goes);
      const elsewhere = r.dead.filter((d) => d.goes);
      if (nowhere.length)
        add(route, n, "J3 · an object names a place and goes nowhere",
          `${nowhere.length}: ${[...new Set(nowhere.map((d) => d.text))].slice(0, 6).join(", ")}`);
      if (elsewhere.length)
        add(route, n, "J3 · an object names a place and goes somewhere else",
          `${elsewhere.length}: ${[...new Set(elsewhere.map((d) => `${d.text} → ${d.goes}`))].slice(0, 4).join(", ")}`);
    }
    if (n === "1440" && row?.onward) {
      /* ⛔ ANY OF THE DECLARED WAYS, NOT ALL OF THEM. A call is about a job, a
         venture OR a room, and `call-15` is about a venture — so demanding
         every listed prefix failed a page for being the wrong instance of
         itself. A row lists the kinds of place a surface leads to; the page
         has to lead to one of them. */
      const want = row.onward.split("·").map((s) => s.trim()).filter(Boolean);
      const hit = want.some((wref) => r.links.some((href) => href && href.startsWith(wref.replace(/\[.*?\]/g, ""))));
      if (!hit)
        add(route, n, "J3 · the declared way onward is not on the page", want.join(" or "));
    }

    /* J4 */
    for (const rep of r.repeats)
      add(route, n, "J4 · a figure repeated in prose beside its own chart",
        `“${rep.draws}” draws ${rep.again.join(", ")} and the prose says it again`);

    await page.close();
  }
}
await browser.close();

function same(a, b) {
  const k = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const x = k(a), y = k(b);
  return x === y || x.includes(y) || y.includes(x);
}

/* ── report ───────────────────────────────────────────────────────────────── */
const byRule = {};
for (const f of findings) (byRule[f.rule] ??= []).push(f);
const withRow = seenRoutes.filter((s) => s.row).length;

console.log(`\n  JOB — ${seenRoutes.length} surfaces × ${WIDTHS.length} widths · ${withRow} of ${seenRoutes.length} have a row in SCREENS.md\n`);
if (!findings.length) {
  console.log("  Every surface has one primary action above the fold, an order that matches what it is for,");
  console.log("  a way onward, no object that names a place without going there, and no figure said twice.\n");
  process.exit(0);
}
console.log(`  ⛔ ${findings.length} findings\n`);
for (const rule of Object.keys(byRule).sort()) {
  console.log(`  ${rule}  (${byRule[rule].length})`);
  for (const f of byRule[rule]) console.log(`    ${f.route} @${f.width}\n        ${f.detail}`);
  console.log();
}
process.exit(1);
