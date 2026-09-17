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

const BASE = "http://localhost:3300";
const WIDTHS = [[1440, 900], [390, 844]];
const AA_NORMAL = 4.5;
const AA_LARGE = 3;

const ROUTES = process.argv.slice(2).filter((a) => a.startsWith("/"));
const ALL = ROUTES.length ? ROUTES : [
  "/", "/welcome", "/market", "/wire", "/work", "/inbox", "/record/bea",
  "/record/bea/followers", "/record/bea/following", "/money", "/money/pending",
  "/analyst", "/make", "/network", "/consensus", "/consensus/prices", "/premium",
  "/race", "/societies", "/society/ew-counsel", "/life?preview=1", "/workroom",
  "/clerk?preview=1", "/onboarding", "/trust", "/seo?preview=1", "/flows?preview=1",
];

/* ⛔ The two things a naive reading of a colour gets wrong, both found on this
   product and both fixed here:

   ① `color-mix()` resolves to `color(srgb 0.95 0.78 0.91)`, whose channels are
      0-1 and NOT 0-255. Read as 0-255 they are a near-black, so every
      `color-mix` ground measures as unreadable when it is 7:1.
   ② A fill is often a positioned SIBLING, not an ancestor. The rail's active
      tile paints its colour with an absolutely-placed element behind the label,
      so walking ancestors finds the white rail and calls white-on-blue 1.00:1. */
const PROBE = `(() => {
  const lum = (c) => {
    const m = c.match(/[\\d.]+/g); if (!m) return null;
    const unit = /^color\\(/.test(c) ? 1 : 255;
    const f = (x) => { x /= unit; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
  };
  const painted = (node) => {
    const c = getComputedStyle(node).backgroundColor;
    const a = c.match(/[\\d.]+/g);
    return a && (a.length < 4 || +a[3] > 0.75) ? c : null;
  };
  const out = [];
  for (const el of document.querySelectorAll("*")) {
    if (el.children.length) continue;
    const text = (el.textContent ?? "").trim();
    if (text.length < 3) continue;
    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) continue;       /* not painted at all */
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || +cs.opacity === 0) continue;

    let n = el, bg = null;
    while (n && n !== document.documentElement) {
      const own = painted(n);
      if (own) { bg = own; break; }
      for (const sib of n.children) {
        if (sib === el || sib.contains(el)) continue;
        const cs2 = getComputedStyle(sib);
        if (cs2.position !== "absolute" && cs2.position !== "fixed") continue;
        const b2 = sib.getBoundingClientRect();
        if (b2.left <= box.left + 1 && b2.right >= box.right - 1 && b2.top <= box.top + 1 && b2.bottom >= box.bottom - 1) {
          const c2 = painted(sib);
          if (c2) { bg = c2; break; }
        }
      }
      if (bg) break;
      n = n.parentElement;
    }
    const l1 = lum(cs.color), l2 = bg ? lum(bg) : null;
    if (l1 === null || l2 === null) continue;
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const size = parseFloat(cs.fontSize);
    const big = size >= 24 || (size >= 18.66 && (+cs.fontWeight || 400) >= 700);
    out.push({ text: text.slice(0, 44), ratio: +ratio.toFixed(2), size, big, fg: cs.color, bg });
  }
  return out;
})()`;

const browser = await chromium.launch();
let worstCount = 0;

for (const route of ALL) {
  const findings = [];
  for (const [w, h] of WIDTHS) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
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
