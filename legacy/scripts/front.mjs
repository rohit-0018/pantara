/* ─── ROUND 32 · P1 · NOTHING ON THE DOOR SENDS A STRANGER BACK TO THE DOOR ──

   ⛔ **THE ROW'S CHECKER: "a cookieless `GET /welcome` yields no anchor whose
   destination answers a `307` — press every one of the 88 and read the status,
   DO NOT READ THE LIST."**

   > # ⛔ **78 OF 91 ANCHORS BOUNCED, DRIVEN BEFORE THE FIX.**
   > *Twelve field tiles · twenty-four canvas blocks (both faces are in the
   > HTML) · fourteen settled rows · twenty places · the rail's own Pantara
   > mark.* **`lib/way.ts` carries the answer taken and the two it refused.**

   ⚑ **THE TEST IS THE STATUS CODE, NEVER THE HREF.** *Four anchors point at
   `/welcome` on purpose and answer 200 — the header wordmark and the two side
   switches, whose own comment explains they re-read rather than navigate.*

   ⛔ **AND IT PRESSES EVERY PUBLIC PAGE, NOT JUST `/welcome`** — *the rail is
   mounted by `app/layout.tsx` on all forty routes, so a bad mark in the visitor
   chrome is on six pages and not one.*

     npm run front                                                          */
import { BASE, aim, budget } from "./_base.mjs";
import "./_ts.mjs";
await aim();
const { PUBLIC } = await import("../src/lib/public.ts");

const B = budget({ seconds: 300, label: "front", every: 20 });
const findings = [];
const rows = [];

for (const page of PUBLIC) {
  /* ⚑ AN API ROUTE IS NOT A PAGE AND HAS NO ANCHORS BY DESIGN. *`PUBLIC` is the
     list of paths the middleware lets through, which is the right list to walk
     and the wrong list to hold to a page's standard.* */
  if (page.startsWith("/api/")) continue;
  /* ⚑ NOR IS A GENERATED IMAGE. *It is asserted below, by content type — a
     route that answers `image/png` has no anchors and is not meant to.* */
  if (page.endsWith("-image")) continue;
  B.spend(page);
  const r = await fetch(`${BASE}${page}`, { redirect: "manual" });
  if (r.status >= 300 && r.status < 400) { rows.push({ page, anchors: 0, bounced: 0, note: `the page itself answers ${r.status}` }); continue; }
  const html = await r.text();
  const hrefs = [...html.matchAll(/href="(\/[^"]*)"/g)]
    .map((m) => m[1].replace(/&amp;/g, "&"))
    .filter((h) => !h.startsWith("/_next/") && !h.startsWith("/icon"));
  const status = new Map();
  for (const h of new Set(hrefs)) {
    const q = await fetch(`${BASE}${h}`, { redirect: "manual" });
    status.set(h, { s: q.status, to: q.headers.get("location") });
  }
  let bounced = 0;
  const worst = [];
  for (const h of hrefs) {
    const v = status.get(h);
    if (v.s >= 300 && v.s < 400) { bounced++; if (!worst.includes(h)) worst.push(h); }
  }
  rows.push({ page, anchors: hrefs.length, bounced, worst });
  /* ⛔ A PAGE WITH NO ANCHORS IS NOT A PAGE THAT PASSED. *Driven the hard way:
     a syntax error in `Canvas.tsx` broke the build, every public page served an
     error with no links in it, and this gate printed "0 of 0 anchors land" and
     a ✓ on all twelve — a perfect score on a product that would not compile.*
     ⛑ **The blind-spot-wearing-a-tick fault, and the most dangerous shape of
     it: the check was keyed to a RATIO, and 0/0 is not a ratio.** */
  if (!hrefs.length) findings.push(`⛔ \`${page}\` serves no anchors at all — a public page with nothing to press is a page that did not render`);
  if (bounced) findings.push(`⛔ \`${page}\` — ${bounced} of ${hrefs.length} anchors answer a redirect to a stranger: ${worst.slice(0, 6).join(" · ")}${worst.length > 6 ? ` … and ${worst.length - 6} more` : ""}`);
}

/* ─── ⛔ AND THE CHROME, PRESSED, AT BOTH WIDTHS ────────────────────────────
   *`P2`'s trap, verbatim: `npm run door` looks at `aside.rail` only, for three
   hrefs, in one context at 1440 — where the hamburger is `display:none` and the
   sheet never opens. **A green `door` is not evidence for this row.***
   ⛔ **THE SHEET IS `<AnimatePresence>{open && …}`, SO A COOKIELESS FETCH SHOWS
   ZERO OF ITS LINKS.** *It has to be PRESSED.* ⚑ *And `PaletteHandle` carries
   `hide-sm`, hidden at ≤700px — a 1440 fault, absent at 390, so its absence on
   a phone was never evidence.* */
B.spend("the chrome, pressed");
const { chromium } = await import("playwright");
const browser = await chromium.launch();
const chrome = [];
for (const w of [1440, 390]) {
  const c = await browser.newContext({ viewport: { width: w, height: w === 1440 ? 1000 : 844 }, isMobile: w === 390, hasTouch: w === 390 });
  const pg = await c.newPage();
  for (const page of ["/welcome", "/enter", "/forgot", "/promises", "/help", "/onboarding"]) {
    await pg.goto(`${BASE}${page}`, { waitUntil: "domcontentloaded" }).catch(() => {});
    await pg.waitForTimeout(1800);
    /* the hamburger: present at all is the fault, but press it if it is */
    const burger = pg.locator('button[aria-label="Open navigation"]').first();
    const hasBurger = (await burger.count()) > 0 && await burger.isVisible().catch(() => false);
    let sheetLinks = 0;
    if (hasBurger) {
      await burger.click({ timeout: 6000 }).catch(() => {});
      await pg.waitForTimeout(900);
      sheetLinks = await pg.evaluate(() => document.querySelectorAll('a[href^="/"]').length);
    }
    const palette = await pg.locator('button', { hasText: /Find anywhere, anyone, any job/ }).count();
    const railHome = await pg.evaluate(() => {
      const a = document.querySelector('aside.rail a[href]');
      return a ? a.getAttribute("href") : null;
    });
    chrome.push({ w, page, hasBurger, sheetLinks, palette, railHome });
    if (hasBurger) findings.push(`⛔ ${w}px signed out · \`${page}\` offers the member navigation sheet — ${sheetLinks} links, twenty of twenty-one of which bounce`);
    if (palette) findings.push(`⛔ ${w}px signed out · \`${page}\` shows the command pill, whose only listener is mounted behind a session — pressing it does nothing at all`);
    if (railHome && railHome !== "/welcome") findings.push(`⛔ ${w}px signed out · \`${page}\` — the rail's first control points at ${railHome}`);
  }
  await c.close();
}
await browser.close();

/* ─── ⛔ AND THE TWO SCREENS A STRANGER READS IN SEQUENCE AGREE ─────────────
   *`P4`: a stranger read a settlement total, a member count and twelve field
   valuations on `/welcome`, and one click later `/enter` called the people
   behind them scenery.* **The test is that the door says what its figures are,
   in the same word the next screen uses.** */
B.spend("the door and the next screen");
const doorText = await (await fetch(`${BASE}/welcome`)).text();
const enterText = await (await fetch(`${BASE}/enter`)).text();
const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, "'").replace(/\s+/g, " ");
const door = strip(doorText), enter = strip(enterText);
const doorSays = /record Pantara wrote to build on/i.test(door);
const enterSays = /record Pantara wrote to build on/i.test(enter);
const stillScenery = /are scenery/i.test(enter);
if (!doorSays) findings.push("⛔ `/welcome` prints a settlement total, a member count and twelve field valuations and never says what they are");
if (!enterSays) findings.push("⛔ `/enter` does not say the same thing the door says, so the two screens are two statements");
if (stillScenery) findings.push("⛔ `/enter` still calls the record scenery, which reads as “none of this is real” about rows that are real");

/* ─── ⛔ EVERY PUBLIC PAGE HAS ITS OWN NAME, READ FROM THE SERVED HTML ──────
   *`P5`: five of six public pages served the tab `Pantara` and, because Next
   merges metadata field by field, all five inherited the root layout's ONE
   description as well.* ⛔ **And `pageMeta("welcome")` failed silently — an
   unknown slug returns a valid object rather than throwing, which is why nobody
   noticed for eleven rounds.** ⚑ *So this reads the TAGS, not the source.* */
B.spend("six names, six descriptions");
const named = [];
for (const page of ["/welcome", "/enter", "/forgot", "/promises", "/help", "/onboarding"]) {
  const h = await (await fetch(`${BASE}${page}`)).text();
  const title = (h.match(/<title>([^<]*)<\/title>/i) ?? [])[1] ?? null;
  const desc = (h.match(/<meta name="description" content="([^"]*)"/i) ?? [])[1] ?? null;
  const og = /property="og:image"|name="twitter:image"/i.test(h);
  named.push({ page, title, desc, og });
}
const titles = named.map((x) => x.title);
const descs = named.map((x) => x.desc);
const uniqueT = new Set(titles).size === titles.length && !titles.includes(null);
const uniqueD = new Set(descs).size === descs.length && !descs.includes(null);
if (!uniqueT) findings.push(`⛔ the six public pages do not have six distinguishable titles: ${JSON.stringify(titles)}`);
if (!uniqueD) findings.push(`⛔ the six public pages do not have six descriptions about those pages: ${JSON.stringify(descs.map((d) => (d ?? "").slice(0, 40)))}`);
const noPreview = named.filter((x) => !x.og).map((x) => x.page);
if (noPreview.length) findings.push(`⛔ no link preview on ${noPreview.join(", ")} — a forwarded Pantara link renders as a bare URL`);

/* ⛔ AND THE PREVIEW IMAGE MUST ANSWER A CALLER WITH NO COOKIE. *A chat client
   fetching one has none by definition — driven before the fix, it answered
   307, so the image would never have rendered for anybody.* */
const ogRes = await fetch(`${BASE}/opengraph-image`, { redirect: "manual" });
const ogOk = ogRes.status === 200 && (ogRes.headers.get("content-type") ?? "").startsWith("image/");
if (!ogOk) findings.push(`⛔ the preview image answers ${ogRes.status} to a caller with no cookie — no platform could ever fetch it`);

/* ⛔ AND THE FORWARDABLE INVITE LINK, WHICH IS WHAT HIS RULING RESTS ON. */
const inv = await (await fetch(`${BASE}/onboarding?i=probe-code`)).text();
const invPreview = /property="og:image"/i.test(inv) && /<title>[^<]+<\/title>/i.test(inv);
if (!invPreview) findings.push("⛔ `/onboarding?i=<code>` — the forwardable invite link — has no preview");

/* ⛔ AND `?to=` MUST STILL WORK — round 29 paid for that chain and this row must
   not break it while removing what fed it. */
B.spend("the ?to= chain");
const bounce = await fetch(`${BASE}/work`, { redirect: "manual" });
const keptTo = (bounce.headers.get("location") ?? "").includes("to=%2Fwork");
if (!keptTo) findings.push(`⛔ the ?to= chain is broken — GET /work redirected to ${bounce.headers.get("location")}`);

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  FRONT — every anchor a stranger can press, by STATUS\n`);
for (const r of rows) console.log(`    ${t(!r.bounced && (r.anchors > 0 || r.note))}  ${r.page.padEnd(13)} ${r.note ?? `${r.anchors - r.bounced} of ${r.anchors} anchors land`}`);
for (const w of [1440, 390]) {
  const rs = chrome.filter((x) => x.w === w);
  const bad = rs.filter((x) => x.hasBurger || x.palette || (x.railHome && x.railHome !== "/welcome"));
  console.log(`    ${t(!bad.length)}  ⛔ ${String(w).padEnd(4)}px signed out · the chrome on all ${rs.length} public pages belongs to a visitor${bad.length ? ` — ${bad.map((x) => x.page).join(", ")}` : ""}`);
}
console.log(`    ${t(uniqueT && uniqueD)}  ⛔ six public pages, six names and six descriptions`);
for (const x of named) console.log(`       ${x.page.padEnd(13)} ${JSON.stringify(x.title)}`);
console.log(`    ${t(ogOk && !noPreview.length && invPreview)}  ⛔ and a forwarded link previews as Pantara — image ${ogRes.status} ${ogRes.headers.get("content-type")}`);
console.log(`    ${t(doorSays && enterSays && !stillScenery)}  ⛔ the door says what its figures are, and \`/enter\` says the same thing`);
console.log(`    ${t(keptTo)}  ⛔ and \`?to=\` still carries the destination — GET /work → ${bounce.headers.get("location")}\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A stranger can press anything on the door and something happens.\n");
process.exit(0);
