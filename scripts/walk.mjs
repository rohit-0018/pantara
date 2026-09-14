/* ─────────────────────────────────────────────────────────────────────────────
   WALK — every route at both widths, looking for the faults you only see by
   driving the page rather than reading it.

     1. sticky inside a clipping or scrolling ancestor (a header that never pins,
        or pins to the wrong box)
     2. a nested scroll container inside another scroll container (a trap)
     3. a scroller with no way out on touch — overflow without overscroll rules
     4. content clipped by a fixed height it exceeds
     5. an interactive target under 32px on the 390 pass
     6. a circle where a rounded square belongs (radius ≥ 50% on a non-circular box)

   Usage: node scripts/walk.mjs [--base URL] [--rule N]
   ──────────────────────────────────────────────────────────────────────────── */
import { chromium } from "playwright";

const BASE = process.argv.includes("--base")
  ? process.argv[process.argv.indexOf("--base") + 1] : "http://localhost:3300";

const ROUTES = [
  "/life?preview=1", "/workroom",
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
const WIDTHS = [{ w: 1440, h: 900, n: "1440" }, { w: 390, h: 844, n: "390" }];

const findings = [];
const add = (route, width, rule, detail) => findings.push({ route, width, rule, detail });

const browser = await chromium.launch();
const ctx = await browser.newContext();

for (const route of ROUTES) {
  for (const { w, h, n } of WIDTHS) {
    const page = await ctx.newPage();
    /* Rule 7: a console error is a fault, not noise. Hydration mismatches in
       particular are invisible on the screen and lethal in production — a tree
       that "won't be patched up" is a tree that can render two different things.
       They are usually generated geometry: Math.cos and Math.sin need not agree
       in the last bit between Node and the browser, so round every coordinate. */
    const shouted = [];
    page.on("console", (m) => { if (m.type() === "error") shouted.push(m.text().slice(0, 150)); });
    page.on("pageerror", (e) => shouted.push("uncaught: " + String(e).slice(0, 150)));
    await page.setViewportSize({ width: w, height: h });
    await page.goto(BASE + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);

    const r = await page.evaluate((isNarrow) => {
      const out = { brokenSticky: [], traps: [], noEscape: [], clipped: [], small: [], circles: [], spill: [], wide: [], ghost: [] };
      const scrolls = (cs) => ["auto", "scroll", "hidden"].includes(cs.overflowY) || ["auto", "scroll", "hidden"].includes(cs.overflowX);
      const scrollParent = (el) => {
        let p = el.parentElement;
        while (p && p !== document.body) {
          const cs = getComputedStyle(p);
          if (scrolls(cs) && cs.overflow !== "visible") return { el: p, cs };
          p = p.parentElement;
        }
        return null;
      };

      for (const el of document.querySelectorAll("body *")) {
        if (!el.checkVisibility?.()) continue;
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();

        if (cs.position === "sticky") {
          const sp = scrollParent(el);
          if (sp && sp.el.scrollHeight <= sp.el.clientHeight + 2)
            out.brokenSticky.push({
              cls: (el.className?.toString?.() ?? "").slice(0, 36),
              txt: (el.textContent ?? "").trim().slice(0, 34),
              inside: (sp.el.className?.toString?.() ?? sp.el.tagName).slice(0, 36),
              overflow: sp.cs.overflow,
            });
        }

        if (scrolls(cs) && (cs.overflowY === "auto" || cs.overflowY === "scroll")) {
          const sp = scrollParent(el);
          if (sp && (sp.cs.overflowY === "auto" || sp.cs.overflowY === "scroll"))
            out.traps.push({
              cls: (el.className?.toString?.() ?? el.tagName).slice(0, 36),
              inside: (sp.el.className?.toString?.() ?? sp.el.tagName).slice(0, 36),
            });
          if (el.scrollHeight > el.clientHeight + 2 && cs.overscrollBehavior === "auto")
            out.noEscape.push({ cls: (el.className?.toString?.() ?? el.tagName).slice(0, 36) });
        }

        if ((cs.overflowY === "hidden" || cs.overflow === "hidden") && el.scrollHeight > el.clientHeight + 8) {
          const box = el.getBoundingClientRect();
          let cutText = null;
          for (const kid of el.querySelectorAll("*")) {
            const kcs = getComputedStyle(kid);
            if (kcs.position === "absolute" || kcs.position === "fixed") continue;
            if (kcs.webkitLineClamp && kcs.webkitLineClamp !== "none") continue;  // deliberate ellipsis
            const t = [...kid.childNodes].filter((x) => x.nodeType === 3)
              .map((x) => x.textContent.trim()).join(" ").trim();
            if (t.length < 12) continue;
            const kb = kid.getBoundingClientRect();
            if (kb.bottom > box.bottom + 2 || kb.right > box.right + 2) { cutText = t; break; }
          }
          if (cutText)
            out.clipped.push({
              cls: (el.className?.toString?.() ?? el.tagName).slice(0, 36),
              lost: el.scrollHeight - el.clientHeight,
              txt: cutText.slice(0, 40),
            });
        }

        if (isNarrow) {
          const styledAsControl =
            (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)") ||
            parseFloat(cs.borderTopWidth) > 0;
          /* A checkbox or radio is hit through its label; if the label is big
             enough, the box itself does not need to be. */
          const wrapped = (el.type === "checkbox" || el.type === "radio") &&
            (el.closest("label")?.getBoundingClientRect().height ?? 0) >= 32;
          const isControl = !wrapped && (
            el.tagName === "INPUT" || el.tagName === "SELECT" || el.tagName === "TEXTAREA" ||
            ((el.tagName === "BUTTON" || el.tagName === "A") && styledAsControl));
          if (isControl && rect.width > 0 && rect.height > 0 && rect.height < 32)
            out.small.push({ tag: el.tagName, h: Math.round(rect.height), txt: (el.textContent ?? "").trim().slice(0, 26) });
        }

        const rad = parseFloat(cs.borderTopLeftRadius) || 0;
        const min = Math.min(rect.width, rect.height);
        const circular = rad >= min / 2 - 1 && min > 0;
        const isSquareish = Math.abs(rect.width - rect.height) < 3;
        const genuinelyRound = el.tagName === "SVG" || el.closest("[data-circle-ok]") || cs.backgroundImage !== "none";
        if (circular && isSquareish && min >= 24 && !genuinelyRound)
          out.circles.push({
            tag: el.tagName, size: Math.round(min),
            cls: (el.className?.toString?.() ?? "").slice(0, 30),
            txt: (el.textContent ?? "").trim().slice(0, 20),
          });
      }
      return out;
    }, w <= 430);

    for (const x of r.brokenSticky) add(route, n, "1 · sticky that cannot pin", `"${x.txt}" inside ${x.inside} (overflow:${x.overflow})`);
    for (const x of r.traps) add(route, n, "2 · scroller inside a scroller", `${x.cls} inside ${x.inside}`);
    for (const x of r.noEscape) add(route, n, "3 · scroller with no overscroll rule", x.cls);
    for (const x of r.clipped) add(route, n, "4 · content clipped by a fixed height", `${x.lost}px lost — "${x.txt}"`);
    for (const x of r.small) add(route, n, "5 · target under 32px", `${x.h}px — "${x.txt}"`);
    for (const x of r.circles) add(route, n, "6 · circle where a rounded square belongs", `${x.size}px ${x.tag} "${x.txt}" ${x.cls}`);
    for (const x of [...new Set(shouted)]) add(route, n, "7 · the console shouted", x);
    for (const x of r.spill) add(route, n, "8 · a label hangs out of its box", `+${x.over}px "${x.txt}" in .${x.cls}`);
    for (const x of r.wide) add(route, n, "9 · content wider than its box", `+${x.over}px "${x.txt}"`);
    for (const x of r.ghost) add(route, n, "10 · an outline with nothing in it", `${x.w}x${x.h} .${x.cls}`);

    await page.close();
  }
}
await browser.close();

const only = process.argv.includes("--rule") ? process.argv[process.argv.indexOf("--rule") + 1] : null;
const shown = only ? findings.filter((f) => f.rule.startsWith(only)) : findings;
const byRule = {};
for (const f of shown) (byRule[f.rule] ??= []).push(f);
if (!shown.length) console.log(`\n  WALK — ${ROUTES.length} routes × 2 widths: clean.\n`);
else {
  console.log(`\n  WALK — ${shown.length} findings\n`);
  for (const rule of Object.keys(byRule).sort()) {
    const items = byRule[rule];
    console.log(`  ${rule}  (${items.length})`);
    const byRoute = {};
    for (const i of items) (byRoute[`${i.route} @${i.width}`] ??= []).push(i.detail);
    for (const [k, v] of Object.entries(byRoute).slice(0, 12)) {
      console.log(`    ${k}`);
      for (const d of [...new Set(v)].slice(0, 4)) console.log(`        ${d}`);
      const u = new Set(v).size;
      if (u > 4) console.log(`        …and ${u - 4} more`);
    }
    if (Object.keys(byRoute).length > 12) console.log(`    …and ${Object.keys(byRoute).length - 12} more routes`);
    console.log("");
  }
}
process.exit(shown.length ? 1 : 0);
