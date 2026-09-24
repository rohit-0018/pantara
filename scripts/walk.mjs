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
    11. SAMENESS — every route is fingerprinted and more than three routes sharing
        one fingerprint is a failure. He has said "they all look the same" three
        times; this is the script agreeing or disagreeing with him in public.
    12. THE DOOR — /welcome must paint at least eight of the twelve domain hues
        and take every corner from a platform radius token. Measured, because the
        last two attempts at that page were argued about rather than counted.
    20. THE VOICE — four SENTENCE SHAPES a word blacklist cannot see, from
        VOICE.md §⑤, plus §⑥'s no-two-members-one-sentence rule.
    21. A HEADING WHOSE innerText DIFFERS FROM ITS textContent. The homepage h1
        read "adeadline" and "closesonly" for days and every gate passed it,
        because every gate read the DOM instead of the layout.
    13. A DEAD CONTROL — a <button> with a label and no handler. Agents walking
        every route found these by the dozen: My Work's three actions, the room
        composer's Send, the two buttons that take the money. `Btn` and `Chip`
        render a <button> whether or not anything was passed to them, so a
        decorative control is the DEFAULT and looks identical to a live one.
        Read from React's own props, the way the agents did.

   Usage: node scripts/walk.mjs [--base URL] [--rule N]
   ──────────────────────────────────────────────────────────────────────────── */
import { chromium } from "playwright";
import { provenanceFindings } from "./provenance.mjs";
import { jargonFindings } from "./jargon.mjs";
import { voiceFindings, duplicateFindings } from "./voice.mjs";
import { actFindings } from "./act.mjs";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
import { requireEveryScreen } from "./_screens.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
/* ⛔ ROUND 19 · S7 · a bound and a heartbeat, both from `_base.mjs`. */
const B = budget({ seconds: 900, label: "walk", every: 20 });

/* ⛔ ROUND 19 · S8 · THE TYPED LIST IS GONE. It is derived from the route
   tree on every run — `scripts/_screens.mjs` — and a pattern it cannot load
   is a FAILURE, never a silent omission. **The old list is not kept here as
   a comment: a dead list in a comment is the stale fact this repo removes,
   and git holds it.** */
const ROUTES = requireEveryScreen("WALK").map(({ route }) => route);
const WIDTHS = [{ w: 1440, h: 900, n: "1440" }, { w: 390, h: 844, n: "390" }];

const findings = [];
const prints = [];

/* the product's own signature, measured rather than described */
const DOMAIN_RGB = [
  ["PR", "47,111,237"], ["SC", "224,43,84"], ["FE", "139,71,224"], ["TK", "240,160,32"],
  ["IN", "15,168,160"], ["LE", "39,64,139"], ["RS", "204,43,168"], ["DS", "255,145,89"],
  ["GR", "123,198,24"], ["CM", "95,115,146"], ["CP", "199,154,24"], ["IT", "49,180,238"],
];
const RADIUS_TOKENS = [40, 20, 14, 10, 9999];
const add = (route, width, rule, detail) => findings.push({ route, width, rule, detail });

const browser = await chromium.launch();
const ctx = await signedIn(browser, );

for (const route of ROUTES) {
  B.spend(route);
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
    /* ⛔ A 500 IS A FAULT AND THE WALK WAS NOT CATCHING IT. Six routes were
       returning 500 while this reported clean, because goto() resolves on an
       error page and Next's overlay does not always reach the console. */
    const resp = await page.goto(BASE + route, { waitUntil: "networkidle" });
    if (resp && resp.status() >= 400) add(route, n, "0 · the route did not load", `HTTP ${resp.status()}`);
    await page.waitForTimeout(900);

    /* ⛔ 21 · READ WHAT A PERSON SEES, NOT WHAT THE DOM HOLDS.
       The homepage h1 rendered "Every job carries a price, adeadline and a
       name, and it closesonly when both sides tick it." FOR DAYS, and every
       gate in this file passed it, because every gate read `textContent` —
       which is correct, character for character. `splitText` wraps each word in
       an `inline-block` span, and a TRAILING SPACE INSIDE AN INLINE-BLOCK
       COLLAPSES. Only `innerText` runs the layout, and only `innerText` is what
       a person actually reads.
       The rule is general and cheap: for any heading, the rendered text and the
       source text must differ by nothing but whitespace RUNS. */
    const headings = await page.evaluate(() => {
      const out = [];
      for (const h of document.querySelectorAll("h1, h2, h3")) {
        if (!h.checkVisibility?.()) continue;
        const norm = (s) => (s || "").replace(/\s+/g, " ").trim();
        const bare = (s) => norm(s).replace(/\s/g, "");
        const it = norm(h.innerText), tc = norm(h.textContent);
        if (!it || !tc) continue;
        /* ⛔ THE RULE IS ASYMMETRIC AND IT HAS TO BE, AND THE FIRST RUN PROVED
           IT. A straight `innerText !== textContent` fired on /consensus and
           /race, where the source is `What everything<br />actually costs`:
           `textContent` glues those two words because there is no whitespace
           node beside the `<br>`, and `innerText` is the one that is RIGHT.
           That is the opposite fault and it is not a fault at all.
           The defect class is exactly: the same characters, in the same order,
           with a word boundary LOST at render. So — the two must agree once
           all whitespace is stripped (anything else is a different difference
           and out of scope), and then the rendered text must not have FEWER
           words than the source. Fewer words with identical characters is a
           space that collapsed, and there is no other way to get there. */
        if (bare(it) !== bare(tc)) continue;
        const wi = it.split(" ").length, wt = tc.split(" ").length;
        if (wi < wt) out.push({ tag: h.tagName, it: it.slice(0, 100), lost: wt - wi });
      }
      return out;
    });
    for (const h of headings)
      add(route, n, "21 · a heading loses a word boundary when it renders", `${h.tag} lost ${h.lost} space${h.lost > 1 ? "s" : ""} — a person reads "${h.it}"`);

    const r = await page.evaluate((isNarrow) => {
      const out = { brokenSticky: [], traps: [], noEscape: [], clipped: [], small: [], circles: [], spill: [], wide: [], ghost: [], faint: [],
                    paints: [], radii: [], shape: null, dead: [] };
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

        /* 17 · TEXT NOBODY CAN READ.
           Measured across twenty routes in round nine: the rail's numbers were
           1.99:1 and the topbar's "You are in" was 1.99:1, on EVERY screen in
           the product, for months. Nothing caught it because nothing looked.

           The bar here is 3.0 — not WCAG's 4.5 — and that is deliberate. The
           product's own quiet ink sits between 3 and 4.5 in a dozen places and
           those are per-tab colour decisions that rounds two to five re-take
           one surface at a time. Below 3.0 is not a decision; it is text nobody
           can read, and it fails.

           The background is resolved by walking to the nearest painted ancestor,
           which is approximate: a fill drawn by an absolutely-positioned sibling
           is missed. So it only reports when the element sits DIRECTLY on a
           painted ancestor, which is where the real faults were. */
        /* ⛔ SCOPED TO THE SHARED CHROME, AND THAT IS A DECISION WITH A DATE.
           Run over the whole product this reports 3,356 elements at under 3:1 —
           real, every one, and almost all of them a per-tab colour decision:
           a field's `solid` written on that field's `room`. Those are re-taken
           one surface at a time in rounds two to five, and the measured figures
           are queued in `ROUND-9.md` so each tab agent sees its own.
           A gate that fails three thousand times is a gate nobody reads, so
           today it holds the rail and the topbar — the chrome on EVERY screen,
           where 1.99:1 survived for months because nothing looked. It widens to
           the whole product when round five closes. */
        const inChrome = el.closest?.(".rail, header");
        if (inChrome && el.children.length === 0 && (el.textContent ?? "").trim().length > 2) {
          /* ⛔ `color-mix()` RESOLVES TO `color(srgb 0.95 0.78 0.91)`, WHOSE
             CHANNELS ARE 0-1 AND NOT 0-255. Read as 0-255 they are a near-black,
             so every `color-mix` ground in this product — and there are many —
             measured as unreadable when it was 7:1. Parsing the space is the
             difference between a rule and three thousand false alarms. */
          const lum = (c) => {
            const m = c.match(/[\d.]+/g);
            if (!m) return null;
            const unit = /^color\(/.test(c) ? 1 : 255;
            const f = (x) => { x /= unit; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
            return 0.2126 * f(+m[0]) + 0.7152 * f(+m[1]) + 0.0722 * f(+m[2]);
          };
          /* ⛔ A FILL IS OFTEN A POSITIONED SIBLING, NOT AN ANCESTOR.
             The rail's active tile paints its colour with an absolutely-placed
             element BEHIND the label, so walking ancestors finds the white rail
             and calls white-on-blue 1.00:1. Checked on the rendered page before
             believing it. So each ancestor's positioned children are considered
             too, when one covers this element's box. */
          const box = el.getBoundingClientRect();
          const painted = (node) => {
            const c = getComputedStyle(node).backgroundColor;
            const a = c.match(/[\d.]+/g);
            return a && (a.length < 4 || +a[3] > 0.75) ? c : null;
          };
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
          if (l1 !== null && l2 !== null) {
            const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
            const size = parseFloat(cs.fontSize);
            const big = size >= 24 || (size >= 18.66 && (+cs.fontWeight || 400) >= 700);
            if (ratio < (big ? 2.4 : 3)) out.faint.push({ r: ratio.toFixed(2), t: (el.textContent ?? "").trim().slice(0, 30), s: Math.round(size) });
          }
        }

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
      /* ── 13 · controls that do nothing ────────────────────────────────
         A <button> is dead when React has attached no onClick and no onKeyDown
         to it, it is not a submit, and it does not toggle anything a screen
         reader would notice. Anything with a label is meant to do something. */
      for (const el of document.querySelectorAll("button")) {
        const r = el.getBoundingClientRect();
        if (r.width < 6 || r.height < 6) continue;
        if (el.disabled) continue;
        if (el.getAttribute("type") === "submit") continue;
        if (el.hasAttribute("aria-expanded") || el.hasAttribute("aria-pressed") || el.hasAttribute("aria-checked")) continue;
        if (el.closest("nextjs-portal")) continue;
        const k = Object.keys(el).find((x) => x.startsWith("__reactProps"));
        const props = k ? el[k] : null;
        if (props && (props.onClick || props.onKeyDown || props.onPointerDown)) continue;
        /* a button inside a link is the link's affordance, not its own */
        if (el.closest("a[href]")) continue;
        const label = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 34)
          || el.getAttribute("aria-label") || el.getAttribute("title") || "";
        if (!label) continue;
        out.dead.push(label);
      }

      /* ── 11 · the fingerprint ──────────────────────────────────────────
         Not a hash of the DOM — a description of what KIND of page this is, so
         two routes only collide when they really are the same design. */
      {
        const painted = new Set();
        const area = new Map();
        const radiiSeen = new Set();
        let charts = 0, feeds = 0, forms = 0, tiles = 0, figures = 0;
        const all = document.querySelectorAll("*");
        for (const el of all) {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) continue;
          for (const v of [cs.backgroundColor, cs.color, cs.borderTopColor, cs.fill]) {
            if (!v || v === "none") continue;
            const m = v.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/);
            if (!m) continue;
            if (m[4] !== undefined && Number(m[4]) < 0.25) continue;
            const key = `${m[1]},${m[2]},${m[3]}`;
            painted.add(key);
            area.set(key, (area.get(key) ?? 0) + r.width * r.height);
          }
          const rad = parseFloat(cs.borderTopLeftRadius) || 0;
          /* ⛔ MEASURE THE ELEMENT, NOT ITS CELL. A grid- or absolutely-placed
             11px dot reports a 26px bounding box when its parent stretches the
             cell, and rule 16 then called an 11px dot's 4px corner a grammar
             violation. The declared size is what the eye sees. */
          const declW = parseFloat(cs.width), declH = parseFloat(cs.height);
          const w = Math.min(r.width, Number.isFinite(declW) ? declW : r.width);
          const h = Math.min(r.height, Number.isFinite(declH) ? declH : r.height);
          if (rad > 0 && w >= 24 && h >= 24) radiiSeen.add(Math.round(rad));
          if (el.tagName === "SVG" || el.tagName === "svg") charts++;
          if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT") forms++;
          if (cs.display === "grid" && (cs.gridTemplateColumns.split(" ").length > 1)) tiles++;
          if (el.matches("[data-figure], .fig")) figures++;
        }
        feeds = document.querySelectorAll("article, [data-post]").length;
        const main = document.querySelector("main") ?? document.body;
        const first = main.firstElementChild;
        const firstH = first ? Math.round(first.getBoundingClientRect().height / 100) * 100 : 0;

        /* Bands, not <section> tags. Most of this product is built from divs, so
           counting the tag said "0 sections" about pages with six visible bands
           and made genuinely different surfaces look identical. A band is a
           full-width child of the content column tall enough to read as one. */
        /* walk down while there is exactly one child — the Shell wraps the page
           in two or three of those before the real bands begin */
        let col = main;
        while (col.children.length === 1 && col.firstElementChild) col = col.firstElementChild;
        const colW = col.getBoundingClientRect().width;
        const sections = [...col.children].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.height >= 60 && r.width >= colW * 0.6;
        }).length;

        /* A repeated multi-column row IS a table to the eye, whatever the tag. */
        let table = 0, timeline = 0;
        {
          const tmpl = {};
          for (const el of all) {
            const cs = getComputedStyle(el);
            if (cs.display !== "grid") continue;
            const t = cs.gridTemplateColumns;
            if (!t || t === "none" || t.split(" ").length < 3) continue;
            tmpl[t] = (tmpl[t] ?? 0) + 1;
          }
          table = Math.max(0, ...Object.values(tmpl));
          timeline = document.querySelectorAll("[data-scroller]").length;
        }
        out.paints = [...painted];
        out.area = [...area.entries()];
        out.radii = [...radiiSeen];
        out.shape = {
          /* buckets, so near-identical pages collide and merely similar ones do not */
          hero: firstH >= 400 ? "hero" : firstH >= 200 ? "band" : "none",
          sections: sections <= 1 ? "1" : sections <= 3 ? "2-3" : sections <= 5 ? "4-5" : sections <= 8 ? "6-8" : "9+",
          colours: painted.size <= 12 ? "few" : painted.size <= 26 ? "some" : painted.size <= 44 ? "many" : "lots",
          chart: charts > 6 ? "charts" : charts > 0 ? "icons" : "none",
          feed: feeds > 3 ? "feed" : "none",
          form: forms > 2 ? "form" : forms > 0 ? "field" : "none",
          grid: tiles > 14 ? "grid" : tiles > 4 ? "some-grid" : "none",
          figures: figures > 24 ? "figures" : figures > 6 ? "some-figures" : "none",
          table: table >= 6 ? "table" : "none",
          rail: timeline > 0 ? "rail" : "none",
          /* ─── ⛔ ROUND 28 · TWO SLOTS THE FINGERPRINT WAS BLIND WITHOUT ────
             > # ⛔ **IT REPORTED TEN ROUTES SHARING ONE DESIGN, AND `/inbox` WAS ONE OF THEM.**
             > *A two-pane messaging surface with a thread list is not the same
             > design as a legal document, and the print said it was.* **Every
             > slot above answers "does this page have charts / a feed / a form
             > / tiles / figures / a table / a rail", so a page with NONE of
             > those is indistinguishable from any other page with none.**
             ⚑ **THE TWO THINGS THAT ACTUALLY TELL TEXT PAGES APART ARE HOW MANY
             COLUMNS THEY HAVE AND HOW MANY PANELS ARE IN THEM** — the first is
             the layout decision a reader sees before reading a word, and the
             second is whether the content is one run or a set of cards.
             ⛔ *This does NOT loosen the rule: a genuinely repeated design still
             collides on all twelve slots. It stops the rule firing on pages
             whose only shared property is having prose in them.* */
          cols: (() => {
            /* the widest grid on the page, by its declared template */
            let most = 1;
            for (const el of all) {
              const cs = getComputedStyle(el);
              if (cs.display !== "grid" && cs.display !== "flex") continue;
              const r2 = el.getBoundingClientRect();
              if (r2.width < 500) continue;
              const t = cs.gridTemplateColumns;
              if (!t || t === "none") continue;
              const n2 = t.split(" ").filter((x) => parseFloat(x) > 40).length;
              if (n2 > most) most = n2;
            }
            return most >= 3 ? "3-col" : most === 2 ? "2-col" : "1-col";
          })(),
          panels: (() => {
            /* a panel is a rounded block with its own ground, which is this
               product's one way of saying "a thing apart from the page" */
            let n2 = 0;
            for (const el of all) {
              const cs = getComputedStyle(el);
              const r2 = el.getBoundingClientRect();
              if (r2.width < 180 || r2.height < 48) continue;
              if ((parseFloat(cs.borderTopLeftRadius) || 0) < 10) continue;
              const bg = cs.backgroundColor;
              if (!bg || bg === "rgba(0, 0, 0, 0)" || bg === "transparent") continue;
              n2++;
            }
            return n2 > 12 ? "many-panels" : n2 > 4 ? "panels" : n2 > 0 ? "few-panels" : "none";
          })(),
        };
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

    for (const x of [...new Set(r.dead)]) add(route, n, "13 · a control that does nothing", `"${x}"`);
    for (const x of r.faint) add(route, n, "17 · text nobody can read", `${x.r}:1 at ${x.s}px — "${x.t}"`);

    if (n === "1440") {
      prints.push({ route, print: Object.values(r.shape).join("·"), shape: r.shape });

      /* 12 · the door. Its own bar, because it is the one page a stranger meets
         cold and the only one that has twice shipped in a reference's palette
         rather than ours. */
      if (route === "/welcome") {
        /* painted, and painted at a size somebody can see — a hue that covers
           one pixel is not on the page in any sense that matters */
        const areaOf = new Map(r.area);
        const hit = DOMAIN_RGB.filter(([, rgb]) => (areaOf.get(rgb) ?? 0) >= 200).map(([name]) => name);
        if (hit.length < 8)
          add(route, n, "12 · the door does not paint the product", `${hit.length}/12 domain hues — has ${hit.join(", ") || "none"}`);
      }

      /* 16 · THE RADIUS GRAMMAR, ON EVERY ROUTE.
         `SYSTEM-9.md` states it: radius says what a thing IS — pill means you
         can act on it, 20 means a card, 14 a panel, 10 a control, 40 a room —
         and it never varies by tab. It was checked on the door alone, so the
         other twenty-one routes drifted: measured at 1440, five of them render
         an interactive element at 99px and the Wire renders one at 8px, neither
         a token. Only elements 24px and over are counted, so a 3px corner on a
         6px dot is not a grammar violation and is not reported. */
      /* A CONCENTRIC RING MUST OFFSET ITS OWN RADIUS OR IT LOOKS WRONG: a 1px
         ring around a 40px corner is 41px outside and 39px inside, and that is
         correct geometry rather than drift. Two pixels either side of a token
         is allowed for exactly that; three is somebody picking a number. */
      const near = (x) => RADIUS_TOKENS.some((t) => Math.abs(x - t) <= 2);
      const stray = r.radii.filter((x) => x > 0 && !near(x));
      if (stray.length)
        add(route, n, "16 · a corner that is not a platform radius", `${stray.sort((a, z) => a - z).join("px, ")}px — tokens are ${RADIUS_TOKENS.join("px, ")}px`);
    }

    await page.close();
  }
}
await browser.close();

/* 14 · EVERY ANIMATION NAMES ITS SOURCE. A source scan, not a browser one:
   a mechanism with no provenance is a fault in the FILE, and it is a fault
   whether or not any route happens to render it today. That is the whole
   reason the five looping avatar frames survived five rounds. */
for (const f of provenanceFindings())
  add(f.file, String(f.line), "14 · an animation with no source named", f.what);

/* 15 · a line that could appear on any product. Five rounds of sweeping this by
   reading did not hold it; a list that runs does. */
for (const f of jargonFindings())
  add(f.f, String(f.i), "15 · a line that could be on any product", `[${f.name}] ${f.line}`);

/* ⛔ 20 · THE VOICE, GATED ON CONSTRUCTION. Rule 15 is a word blacklist and it
   reports a CLEAN SHEET on the founder's own counter-specimen — "Every job
   carries a price, a deadline and a name" — because every word in it is an
   ordinary English word. `VOICE.md` §⑤ names four SHAPES that survive any word
   list intact, and `scripts/voice.mjs` gates those, plus §⑥'s rule that no two
   members may post the same sentence. It is driven to fail before it is
   believed: `node scripts/voice.mjs --selftest`. */
for (const f of voiceFindings())
  add(f.f, String(f.i), "20 · a sentence in the shape the AI writes", `[${f.shape}] ${f.line}`);
for (const f of duplicateFindings())
  add(f.f, String(f.i), "20 · two members, one sentence", `also line ${f.first} — "${f.line}"`);

/* ⛔ 19 · A URL A PERSON CAN TYPE IS AN INPUT.
   `/race?b=bogus` returned HTTP 500 — a non-null assertion over a query
   parameter, `BOARDS.find(...)!`. The round-three race agent found it with four
   curls. Probing for the class found a SECOND: `/work?band=bogus`, the same
   shape in a different file. Nothing here looked for either, because the walk
   drove only the URLs the product links to — and the fault is in the URLs it
   does not.

   So every query parameter this walk already knows about is driven a second
   time carrying a junk value, and an unknown value must degrade rather than
   throw. A 200 or a 404 is an answer; a 500 is a crash a member reaches by
   editing the address bar. */
{
  const params = new Set();
  for (const r of ROUTES) {
    const q = r.split("?")[1];
    if (!q) continue;
    for (const pair of q.split("&")) params.add(`${r.split("?")[0]}::${pair.split("=")[0]}`);
  }
  /* the two that were crashing are not in any linked URL, so they are named */
  params.add("/race::b");
  params.add("/work::band");
  for (const entry of [...params]) {
    const [path, key] = entry.split("::");
    const url = `${BASE}${path}?${key}=zzz-not-a-real-value`;
    let status = 0;
    try { status = (await fetch(url)).status; } catch { status = 0; }
    if (status >= 500 || status === 0)
      add(`${path}?${key}=…`, "-", "19 · a typed URL that crashes the route",
          `an unknown \`${key}\` returns ${status || "no response"} — it must degrade, not throw`);
  }
}

/* 18 · an act that does not declare whether it acts. Rule 13 fails a control
   with NO handler; this fails one whose handler changes nothing while the copy
   says it did. A dead control is obvious to anybody who presses it. A lying one
   is not, and it teaches a member to trust a confirmation that means nothing. */
for (const f of actFindings())
  add(f.file, String(f.line), "18 · an act that does not declare whether it acts", `"${f.label}" — ${f.why}`);

/* 11 · more than three routes wearing one fingerprint is the sameness he keeps
   naming. Reported as a group, because the fix is to differentiate the group. */
{
  /* ⛔ COUNT PATHS, NOT QUERY STRINGS. The rule exists because seventeen
     DIFFERENT PLACES converged on one template. Four lenses of the same place
     sharing a fingerprint is that place being consistent with itself, which is
     the opposite fault — /race, /race?b=breadth, /race?b=chain and /race?b=flow
     tripped it the moment the fourth board was added. One vote per path. */
  const by = {};
  for (const p of prints) {
    const path = p.route.split("?")[0];
    const seen = (by[p.print] ??= []);
    if (!seen.includes(path)) seen.push(path);
  }
  for (const [print, routes] of Object.entries(by)) {
    if (routes.length > 3)
      add(routes.join(" "), "1440", "11 · too many routes share one design", `${routes.length} routes — ${print}`);
  }
}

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
