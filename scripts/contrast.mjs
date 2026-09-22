/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─────────────────────────────────────────────────────────────────────────────
   CONTRAST — every readable string on a route, at both widths, worst first.

   ⛔ THIS EXISTS BECAUSE I GOT IT WRONG TWICE IN ONE ROUND, THE SAME WAY BOTH
   TIMES.

   Checking a walk finding by hand, I reached for `document.querySelectorAll`
   and `.find()` — the FIRST element carrying a string. On `/welcome`, "Pantara"
   has SEVENTEEN copies: one base layer at 17.13:1, and one clipped copy inside
   each of twelve coloured blocks, seven of which are under 4.5:1. `.find()`
   returns the base layer. So I reported a real failure as a false positive, in
   a commit message, to the founder.

   A page is not a set of strings. It is a set of ELEMENTS, and the same words
   can be painted a dozen times on a dozen grounds. So this enumerates every
   one and reports the WORST, and it resolves each element's fill the way the
   browser paints it rather than the way an ancestor walk assumes it.

   Run:  npm run contrast                 — every route in the walk's list
         npm run contrast -- /welcome     — one route, every copy printed

   It is a lens, not a gate: `npm run walk` rule 17 is the gate, and it stays
   scoped to the shared chrome until the open faults in `ROUND-9.md` close.
   ──────────────────────────────────────────────────────────────────────────── */

import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 600, label: "contrast", every: 20 });

const WIDTHS = [[1440, 900], [390, 844]];
/* ⛔ ROUND 19 · S6 · `--selftest` raises both floors past the highest ratio
   any pair of colours can reach (21:1 is white on black), so EVERY string is
   under its floor and the gate must say so. Its red had never been seen. */
const SELFTEST = process.argv.includes("--selftest");
const AA_NORMAL = SELFTEST ? 99 : 4.5;
const AA_LARGE = SELFTEST ? 99 : 3;

const ROUTES = process.argv.slice(2).filter((a) => a.startsWith("/"));
/* ⛔ ROUND 19 · S8 · the typed list is derived. Arguments still win, so a
   single route can still be driven by hand. */
const ALL = ROUTES.length ? ROUTES : requireEveryScreen("CONTRAST").map(({ route }) => route);

/* ⛔ THE FOUR THINGS A NAIVE READING OF A COLOUR GETS WRONG. All four were found
   on THIS product, two of them by round-three agents reading this very file:

   ① `color-mix()` resolves to `color(srgb 0.95 0.78 0.91)`, whose channels are
      0-1 and NOT 0-255. Read as 0-255 they are a near-black, so every
      `color-mix` ground measures as unreadable when it is 7:1.
   ② A fill is often a positioned SIBLING, not an ancestor. The rail's active
      tile paints its colour with an absolutely-placed element behind the label,
      so walking ancestors finds the white rail and calls white-on-blue 1.00:1.
   ③ A TRANSLUCENT layer is not an absent layer. Skipping anything under an
      alpha threshold made a `rgba(…,.74)` plate invisible and reported white on
      it as a failure at a painted 11.57:1.
   ④ The INK has an alpha too. `rgba(255,255,255,.8)` is not white, and reading
      it as white flatters every faded line in the product. */
const PROBE = `(() => {
  /* ⛔ ROUND THREE · TWO AGENTS FOUND THE SAME BUG IN THIS FILE, INDEPENDENTLY.
     The first version accepted a background only at alpha > 0.75 and SKIPPED
     anything more translucent. So the Canvas label plate — \`rgba(22,12,39,.74)\`,
     one hundredth under the threshold — was invisible to the lens, which then
     reported the white text on it as a failure when its painted value is
     11.57:1. And it ignored the TEXT's own alpha entirely, so every faded-white
     line in the product read better than it looks.

     A translucent layer is not an absent layer. Every layer from the element up
     to the first opaque one is collected and composited in paint order, and the
     ink is composited over the result. That is what the browser does. */
  const parse = (c) => {
    const m = c.match(/[\\d.]+/g); if (!m) return null;
    const unit = /^color\\(/.test(c) ? 1 : 255;
    const a = /^(rgba|color)/.test(c) && m.length > 3 ? +m[3] : 1;
    return { r: +m[0] / unit, g: +m[1] / unit, b: +m[2] / unit, a };
  };
  const over = (src, dst) => ({
    r: src.r * src.a + dst.r * (1 - src.a),
    g: src.g * src.a + dst.g * (1 - src.a),
    b: src.b * src.a + dst.b * (1 - src.a),
    a: 1,
  });
  const lum = (c) => {
    const f = (x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const out = [];
  for (const el of document.querySelectorAll("*")) {
    if (el.children.length) continue;
    const text = (el.textContent ?? "").trim();
    /* THE FIFTH BLIND SPOT, AND IT WAS MINE. This read text.length < 3, which
       meant every SINGLE-DIGIT AND TWO-CHARACTER STRING IN THE PRODUCT HAD
       NEVER BEEN CHECKED: every step numeral, every count badge, every "3d" and
       "27". Round three measured the five numerals in "How a job travels" at
       2.15, 2.62 and 3.31 by hand and this file reported the page clean,
       because a numeral is one character long. A figure is the shortest and the
       most important string on a surface. The skip is for elements carrying no
       readable character at all, not for short ones. */
    /* (and no \p{L} here: this whole probe lives in a TEMPLATE LITERAL, where
       a backslash-p is not an escape and silently becomes a literal "p" — the
       first version of this fix compiled and matched nothing.) */
    if (!/[0-9A-Za-z]/.test(text)) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || +cs.opacity === 0) continue;

    /* every painted layer between this element and the first opaque ground,
       nearest first — including positioned siblings that cover this box, which
       is how the rail's active tile paints behind its own label */
    const layers = [];
    let n = el, grounded = false;
    while (n && n !== document.documentElement) {
      const own = parse(getComputedStyle(n).backgroundColor);
      if (own && own.a > 0) { layers.push(own); if (own.a >= 0.999) { grounded = true; break; } }
      for (const sib of n.children) {
        if (sib === el || sib.contains(el)) continue;
        const cs2 = getComputedStyle(sib);
        if (cs2.position !== "absolute" && cs2.position !== "fixed") continue;
        const b2 = sib.getBoundingClientRect();
        if (b2.left <= box.left + 1 && b2.right >= box.right - 1 && b2.top <= box.top + 1 && b2.bottom >= box.bottom - 1) {
          const c2 = parse(cs2.backgroundColor);
          if (c2 && c2.a > 0) { layers.push(c2); if (c2.a >= 0.999) grounded = true; }
        }
      }
      if (grounded) break;
      n = n.parentElement;
    }
    /* nothing opaque found: the browser paints the canvas, which is white */
    let bg = { r: 1, g: 1, b: 1, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);

    const ink0 = parse(cs.color);
    if (!ink0) continue;
    /* ⛔ AND THE INK'S OWN ALPHA. \`rgba(255,255,255,.8)\` is not white. */
    const ink = over({ ...ink0, a: ink0.a * (+cs.opacity || 1) }, bg);

    const l1 = lum(ink), l2 = lum(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize);
    const big = size >= 24 || (size >= 18.66 && (+cs.fontWeight || 400) >= 700);
    out.push({ text: text.slice(0, 44), ratio: +ratio.toFixed(2), size, big, layers: layers.length });
  }
  return out;
})()`;

const browser = await chromium.launch();
let worstCount = 0;

for (const route of ALL) {
  B.spend(route);
  const findings = [];
  for (const [w, h] of WIDTHS) {
    const page = await (await signedIn(browser, { viewport: { width: w, height: h } })).newPage();
    let ok = true;
    try {
      const r = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 25_000 });
      if (!r || r.status() >= 400) { console.log(`  ${route} @${w} → HTTP ${r?.status()}`); ok = false; }
    } catch { console.log(`  ${route} @${w} → did not load`); ok = false; }
    if (ok) {
      await page.waitForTimeout(500);
      const rows = await page.evaluate(PROBE);
      for (const x of rows) {
        const floor = x.big ? AA_LARGE : AA_NORMAL;
        if (x.ratio < floor) findings.push({ ...x, w, floor });
      }
    }
    await page.close();
  }
  if (!findings.length) continue;

  /* ⛔ THE WHOLE POINT: group by the string, and keep the WORST copy of it, not
     the first one found. `copies` counts the FAILING copies across both widths
     — so a string that is fine in nine places and unreadable in one cannot
     hide behind the nine, and the number says how much of the page it is. */
  const byText = new Map();
  for (const f of findings) {
    const seen = byText.get(f.text);
    if (!seen || f.ratio < seen.ratio) byText.set(f.text, { ...f, copies: (seen?.copies ?? 0) + 1 });
    else byText.set(f.text, { ...seen, copies: seen.copies + 1 });
  }
  const rows = [...byText.values()].sort((a, z) => a.ratio - z.ratio);
  worstCount += rows.length;
  console.log(`\n  ${route}`);
  for (const r of rows) {
    console.log(
      `    ${String(r.ratio).padStart(6)}:1  needs ${r.floor}  ${String(r.size).padStart(5)}px` +
      `  ${String(r.copies).padStart(3)} failing  "${r.text}"`,
    );
  }
}

await browser.close();
console.log(worstCount ? `\n  ${worstCount} strings below their floor.\n` : "\n  Every string clears its floor.\n");

/* ─── ROUND 19 · S6 · THIS GATE HAD NO ENDING ────────────────────────────────

   ⛔ **IT RAN FOR 103 SECONDS, PRINTED "Every string clears its floor." AND
   EXITED 0 — AND IT WOULD HAVE PRINTED THAT WITH A STRING UNDER THE FLOOR**,
   because `process.exit` appeared in it ZERO times and a script that falls off
   its last line exits 0 whatever it found.

   ⚑ `ROUND-18` §⑩b cites this gate's green at the close of that round. **That
   green was worth nothing, and so was every other one it has ever printed.**

   ⛔ AND `--selftest` RAISES THE FLOOR SO HIGH THAT EVERY STRING IS UNDER IT.
   *A gate whose red has never been seen is a gate whose green means nothing —
   which is the whole of this row.* */
if (process.argv.includes("--selftest")) {
  const ok = worstCount > 0;
  console.log(`  SELFTEST — the floor was raised past every string: ${worstCount} reported below it`);
  console.log(`  ${ok ? "✓  the gate fails when a string is under its floor." : "⛔  THE GATE FOUND NOTHING WITH THE FLOOR ABOVE EVERYTHING."}\n`);
  process.exit(ok ? 0 : 1);
}
process.exit(worstCount ? 1 : 0);
