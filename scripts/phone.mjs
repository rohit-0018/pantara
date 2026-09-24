/* ─── ROUND 30 · M4 · THE PRODUCT WORKS ON A PHONE ──────────────────────────

   ⛔ **THE ROW'S CHECKER: "the phone navigation opens on every route for every
   slug · driven at 390px, signed out and signed in, opening the sheet on any
   route."**

   > # ⛔ **WHAT IT WAS BUILT FOR, AND IT WAS DRIVEN BEFORE IT WAS FIXED.**
   > *Below 900px `globals.css` hides the rail, so this sheet is the ONLY way to
   > reach any tab. `MobileNav.tsx:70` read `SURFACE_HUE[s.slug]` with no
   > fallback and the slug `projects` had no key — so opening the sheet threw on
   > **every route**, signed in or out, not only on `/projects`.* ⚑ **Driven at
   > 390 on `/market`: the page went to "THIS PAGE DID NOT LOAD" — which is
   > `M2`'s boundary doing its job, and before `M2` it was a white screen with
   > no way back but the browser button.**

   ⛔ **IT ASSERTS THE CLASS, NOT THE INSTANCE.** *Giving `projects` a hue fixes
   one slug; `surfaceHue()` makes the lookup total so no slug can throw again.
   **Which means a missing hue is now SILENT** — so this gate names every
   `SURFACES` slug with no key of its own as a finding, because a place quietly
   wearing the brand is round fifteen's stale rule all over again.*

   ⚑ **AND IT MOVES.** *The row's END is "can open the navigation and move
   around the product", so it opens the sheet, presses through it, and opens it
   again on what it landed on.*

     npm run phone                                                          */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { SURFACE_HUE } = await import("../src/lib/palette.ts");
const { SURFACES } = await import("../src/lib/surfaces.ts");

const B = budget({ seconds: 420, label: "phone", every: 20 });
const findings = [];
const browser = await chromium.launch();

/* ⛔ EVERY SLUG WITH NO KEY OF ITS OWN. *`surfaceHue()` will not throw on one
   any more, which is exactly why it has to be said out loud.* */
const hueless = SURFACES.filter((s) => !SURFACE_HUE[s.slug]).map((s) => s.slug);
for (const slug of hueless) findings.push(`⛔ \`${slug}\` is a surface with no hue of its own — it wears the brand by default, and the rail cannot tell it apart`);

const phone = async () => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message.split("\n")[0]));
  return { c, p, errs };
};

/* opens the sheet on whatever page is loaded, and says what it found */
const openSheet = async (p) => {
  const opener = p.locator('button[aria-label="Open navigation"]').first();
  if (!(await opener.count())) return { opener: false, links: [], shown: 0 };
  await opener.click({ timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(900);
  /* the sheet is PORTALLED to the body and sits above the page; its own links
     are the ones inside the fixed panel. */
  const links = await p.evaluate(() => {
    const panel = [...document.body.children].find((n) => {
      const st = getComputedStyle(n);
      return st.position === "fixed" && parseInt(st.zIndex || "0", 10) >= 121;
    }) ?? [...document.querySelectorAll("div")].find((n) => getComputedStyle(n).position === "fixed" && n.querySelectorAll('a[href^="/"]').length > 8);
    return panel ? [...panel.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute("href")) : [];
  });
  return { opener: true, links, shown: links.length };
};

const WANT = SURFACES.map((s) => `/${s.slug}`);

/* ─── ① SIGNED OUT — AND "NO OPENER" IS NOT A PASS ──────────────────────────
   ⛔ **THE FIRST VERSION PRINTED "no opener (public chrome)" WITH A ✓ ON FOUR
   ROUTES, WHICH IS A BLIND SPOT WEARING A TICK.** *Driven: signed out at 390 the
   product serves a REDUCED public bar — Pantara · Market · How it holds · Sign
   in · Join — because round 29 made the member nav conditional on a session
   (`Rail.tsx`: `{handle && <Nav …/>}`). That is correct product: a stranger has
   no 21-tab member sheet to open.* **So what is asserted is the thing that IS
   true — that a signed-out phone still has a way in and a way to look around —
   rather than the absence of the thing that is not.** */
B.spend("signed out");
const out = await phone();
const outSeen = [];
for (const route of ["/market", "/wire", "/record/ines", "/projects"]) {
  await out.p.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await out.p.waitForTimeout(2300);
  const body = await out.p.locator("body").innerText().catch(() => "");
  const broke = body.includes("THIS PAGE DID NOT LOAD");
  const s = await openSheet(out.p);
  const hrefs = await out.p.evaluate(() => [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute("href")));
  const wayIn = hrefs.some((x) => x === "/enter" || x.startsWith("/enter?") || x === "/onboarding");
  const wayRound = hrefs.some((x) => x === "/market" || x === "/welcome");
  outSeen.push({ route, ...s, broke, wayIn, wayRound });
  if (broke) findings.push(`⛔ signed out at 390, \`${route}\` is on the error boundary before anything is pressed`);
  if (s.opener && s.shown === 0) findings.push(`⛔ signed out at 390, the sheet opens empty on \`${route}\``);
  if (!wayIn) findings.push(`⛔ signed out at 390 there is no way in from \`${route}\` — no /enter and no /onboarding anywhere on the page`);
  if (!wayRound) findings.push(`⛔ signed out at 390 there is no way to look around from \`${route}\` — the public bar carries neither the Market nor the front door`);
}
if (out.errs.length) findings.push(`⛔ signed out at 390 the page threw: ${[...new Set(out.errs)].join(" · ")}`);
await out.c.close();

/* ─── ② SIGNED IN, AND EVERY SURFACE IS IN THE SHEET ────────────────────── */
B.spend("signed in");
const inn = await phone();
const h = `phone${Date.now().toString(36)}`;
const joined = await inn.p.request.post(`${BASE}/api/join`, {
  headers: { "x-forwarded-for": `10.66.4.${Math.floor(Math.random() * 250)}` },
  data: { handle: h, email: `${h}@pantara.test`, password: "a gate drives the product", kind: "person",
          picked: ["SC"], capital: "none", consent: { record: "public", card: "private", contact: "members" } },
});
if (joined.status() !== 200) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the door refused the join: ${joined.status()}\n`);
  await browser.close(); process.exit(2);
}

const innSeen = [];
for (const route of ["/market", "/projects", `/record/${h}`, "/money", "/make"]) {
  await inn.p.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await inn.p.waitForTimeout(2300);
  const broke = (await inn.p.locator("body").innerText().catch(() => "")).includes("THIS PAGE DID NOT LOAD");
  const s = await openSheet(inn.p);
  innSeen.push({ route, ...s, broke });
  if (broke) findings.push(`⛔ signed in at 390, \`${route}\` is on the error boundary`);
  if (!s.opener) findings.push(`⛔ signed in at 390 there is no way to open the navigation on \`${route}\``);
  else {
    const missing = WANT.filter((w) => !s.links.includes(w));
    if (missing.length) findings.push(`⛔ the sheet on \`${route}\` is missing ${missing.length} of ${WANT.length} surfaces: ${missing.join(", ")}`);
  }
}

/* ─── ③ ⛔ AND IT MOVES — the row's END, not its symptom ──────────────────── */
B.spend("moving through it");
await inn.p.goto(`${BASE}/market`, { waitUntil: "domcontentloaded" });
await inn.p.waitForTimeout(2300);
await openSheet(inn.p);
await inn.p.locator('a[href="/projects"]').last().click({ timeout: 10000 }).catch(() => {});
await inn.p.waitForTimeout(2600);
const landed = new URL(inn.p.url()).pathname;
const stillWorks = await openSheet(inn.p);
const moved = landed === "/projects" && stillWorks.opener && stillWorks.shown >= WANT.length;
if (landed !== "/projects") findings.push(`⛔ pressing a place in the sheet did not go there — landed on \`${landed}\``);
else if (!stillWorks.opener) findings.push("⛔ after moving once through the sheet there is no way to open it again");
else if (stillWorks.shown < WANT.length) findings.push(`⛔ the sheet came back with ${stillWorks.shown} of ${WANT.length} places`);
if (inn.errs.length) findings.push(`⛔ signed in at 390 the page threw: ${[...new Set(inn.errs)].join(" · ")}`);
await inn.c.close();
await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  PHONE — 390px, and the sheet is the only way to reach a tab\n`);
console.log(`    ${t(!hueless.length)}  ⛔ every one of the ${SURFACES.length} surfaces has a hue of its own${hueless.length ? ` — ${hueless.join(", ")} do not` : ""}`);
for (const s of outSeen) console.log(`    ${t(!s.broke && s.wayIn && s.wayRound && (!s.opener || s.shown > 0))}  signed out · ${s.route.padEnd(14)} ${s.opener ? `sheet of ${s.shown}` : "public bar"} · way in ${t(s.wayIn)} · way round ${t(s.wayRound)}`);
for (const s of innSeen) console.log(`    ${t(!s.broke && s.opener && s.shown >= WANT.length)}  signed in  · ${s.route.padEnd(14)} ${s.opener ? `sheet of ${s.shown}` : "⛔ NO OPENER"}`);
console.log(`    ${t(moved)}  ⛔ and a member can move: sheet → /projects → sheet again\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member on a phone can open the navigation and move around the product.\n");
process.exit(0);
