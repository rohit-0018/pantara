/* ⛔ ROUND 21 · D4 · SIGNED IN. Every route requires a session now, so a
   cookieless context is redirected to the front door and a gate without one
   would measure the door and report it as the product. */
/* ─── ROUND 20B · B2 · FROM THE RAIL TO A PROJECT'S STUDIO ──────────────────

   ⛔ **THE ONE WALK NOTHING MEASURED.** `npm run reach --places` asks whether a
   PLACE has a door and `npm run loop` asks whether a door comes BACK. **Neither
   asks whether a member who wants to look at their own projects can get from
   the rail to one** — and until this round they could not.

   **DRIVEN BEFORE THE ROW: `href="/projects"` appears ZERO times in `src/`.**
   *It serves 200, it is registered in `surfaces.ts`, and round twenty's `W1`
   gave its rail slot to the Workshop.* ⛔ **So the only surviving path to the
   index of your own projects was opening the directory of all 21 places and
   finding it there — not zero paths, one, and it is the one a stranger never
   takes.**

   ── WHAT IT REFUSES TO USE ─────────────────────────────────────────────────

   ⛔ **NO TYPED URL AND NO ALL-PLACES PALETTE.** *The palette is a real door and
   it is not the one being tested: a walk that may open a directory of every
   place in the product proves nothing about whether a path exists.*
   ⚑ **AND THE RAIL STAYS AT SIX — `W1`'s ruling is not reopened.** The walk
   starts at whatever the rail holds and clicks.                              */
import { chromium } from "playwright";
import { BASE, aim, budget, signedIn } from "./_base.mjs";
await aim();
import "./_ts.mjs";

const B = budget({ seconds: 240, label: "studio-walk", every: 20 });
const { DEFAULT_RAIL } = await import("../src/lib/rail.ts");

const browser = await chromium.launch();
const page = await (await signedIn(browser, { viewport: { width: 1440, height: 1000 } })).newPage();
const settle = async () => {
  await page.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(220);
};

/* ⛔ THE RAIL IS DERIVED, NEVER TYPED — `lib/rail.ts` is its one home. */
const rail = DEFAULT_RAIL.map((s) => (s === "" ? "/" : `/${s}`));

const links = async () => page.evaluate(() => {
  const m = document.querySelector("main") || document.body;
  return [...new Set([...m.querySelectorAll("a[href^='/']")]
    .filter((a) => a.getBoundingClientRect().width > 0)
    .map((a) => a.getAttribute("href")))];
}).catch(() => []);

const trail = [];
let index = null, studio = null;

/* ① from each rail tile, is the project index one press away? */
outer: for (const r of rail) {
  B.spend(r);
  try { await page.goto(BASE + r, { waitUntil: "domcontentloaded" }); } catch { continue; }
  await settle();
  for (const l of await links()) {
    if (l.split("?")[0].replace(/\/$/, "") === "/projects") { index = { from: r, href: l }; break outer; }
  }
}

/* ② and from the index, is a project's Studio one press further? */
if (index) {
  trail.push(`rail ${index.from}`, `→ ${index.href}`);
  try { await page.goto(BASE + index.href, { waitUntil: "domcontentloaded" }); await settle(); } catch {}
  const to = (await links()).find((l) => /^\/block\//.test(l));
  if (to) {
    trail.push(`→ ${to}`);
    try { await page.goto(BASE + to, { waitUntil: "domcontentloaded" }); await settle(); } catch {}
    /* the Studio is the Gantt and the money — the things he named */
    const has = await page.evaluate(() => ({
      gantt: !!document.querySelector(".gt"),
      money: !!document.querySelector(".st-figs"),
    })).catch(() => ({ gantt: false, money: false }));
    if (has.gantt && has.money) studio = { href: to, ...has };
  }
}

/* ─── ROUND 20B · B3 · THE SAME FIGURES, ASSERTED RATHER THAN LOOKED AT ─────

   ⛔ **`W6` CLOSED BECAUSE A PROJECT'S MONEY WAS COMPUTED IN TWO FILES WITH TWO
   OPINIONS.** *A second money read drawn for the new surface would be that
   fault reintroduced by the row that joined the halves.* **So this compares
   what the Studio's FLOOR prints for a project against what that project's own
   page prints, and they must be the same string.**

   ⚑ *It reads the rendered pages, not the functions — two callers of one
   function can still disagree if one of them formats differently, and a figure
   a reader can see is the only one that counts.* */
let figures = null;
if (studio) {
  B.spend("figures");
  const id = studio.href.split("/")[2];
  /* what the Studio's floor says about this project */
  try { await page.goto(BASE + "/make", { waitUntil: "domcontentloaded" }); await settle(); } catch {}
  const onFloor = await page.evaluate((id) => {
    const row = [...document.querySelectorAll(".fl")]
      .find((a) => (a.getAttribute("href") || "").includes(`/block/${id}`));
    if (!row) return null;
    return {
      gbp: row.querySelector(".fl-gbp")?.textContent?.trim() ?? null,
      closed: row.querySelector(".fl-facts")?.textContent?.trim().split(" can begin")[0] ?? null,
    };
  }, id).catch(() => null);

  /* and what the project's own page says */
  try { await page.goto(BASE + studio.href, { waitUntil: "domcontentloaded" }); await settle(); } catch {}
  const onPage = await page.evaluate(() => {
    const worth = [...document.querySelectorAll("*")]
      .find((e) => /^WORTH$/i.test((e.textContent || "").trim()) && e.children.length === 0);
    const fig = worth?.parentElement?.querySelector(".fig");
    return { gbp: fig?.textContent?.trim() ?? null };
  }).catch(() => null);

  figures = { id, onFloor, onPage };
}

/* ⛔ B4 · does the joined tab say what it cannot do yet? */
let honest = false;
try {
  await page.goto(BASE + "/make", { waitUntil: "domcontentloaded" });
  await settle();
  honest = await page.evaluate(() => {
    const m = document.querySelector("main") || document.body;
    const acts = m.querySelectorAll("button").length > 0;
    const says = /moves nothing yet|nothing has moved yet/i.test(m.innerText || "");
    return !acts || says;
  });
} catch {}

await browser.close();

console.log(`\n  STUDIO WALK — from the rail, no typed URL, no all-places palette`);
console.log(`                the rail holds ${rail.length} tiles: ${rail.join(" ")}\n`);
if (!index) {
  console.log(`    ✗  the project index is not one press from any rail tile\n`);
  console.log(`  ⛔ THERE IS NO PATH FROM "I WANT TO LOOK AT MY PROJECTS" TO LOOKING AT THEM.\n`);
  process.exit(1);
}
console.log(`    ✓  ${trail.join("  ")}`);
if (!studio) {
  console.log(`    ✗  no project on the index opens a Studio carrying the Gantt AND the money\n`);
  process.exit(1);
}
console.log(`    ✓  and it carries the Gantt and the money he named`);

/* ⛔ B3 · ONE PROJECT, TWO SURFACES, ONE FIGURE. */
if (!figures?.onFloor?.gbp || !figures?.onPage?.gbp) {
  console.log(`    ✗  could not read the same figure on both surfaces for ${figures?.id ?? "?"}\n`);
  process.exit(1);
}
/* ⛔ IT COMPARES THE QUANTITY, NOT THE STRING, AND THE FIRST VERSION COMPARED
   THE STRING AND WAS WRONG. Driven: `£302k` on the floor against `£302,100` on
   the page — **the same money in two forms**, and the forms are the product's
   own rule rather than a bug: a figure in a LIST is short, a figure in a HERO
   is exact. `£527k` in the frozen panel and `£949,680` in a block hero are the
   same pattern everywhere.

   **A gate demanding one string would have forced the product to print
   `£302,100` inside an eleven-row list to satisfy an instrument.** What `W6`
   forbids is two OPINIONS about one quantity, so that is what this asks. */
const num = (v) => {
  const t = v.replace(/[£,\s]/g, "");
  const mult = /m$/i.test(t) ? 1e6 : /k$/i.test(t) ? 1e3 : 1;
  return parseFloat(t) * mult;
};
const a = num(figures.onFloor.gbp), z = num(figures.onPage.gbp);
/* the short form rounds to three significant figures, so agreement is within
   half a unit of the coarser of the two */
const tol = Math.max(Math.abs(a), Math.abs(z)) * 0.005;
const same = Math.abs(a - z) <= tol;
console.log(`    ${same ? "✓" : "✗"}  ${figures.id} is worth ${figures.onFloor.gbp} on the Studio's floor and ${figures.onPage.gbp} on its own page`);
if (same && figures.onFloor.gbp !== figures.onPage.gbp)
  console.log(`         (the same quantity in two forms — short in a list, exact in a hero)`);
if (!same) {
  console.log(`\n  ⛔ ONE PROJECT, TWO QUANTITIES — ${a} against ${z}. \`W6\` closed because a`);
  console.log(`     project's money was computed in two files with two opinions; this is that`);
  console.log(`     fault on two surfaces.\n`);
  process.exit(1);
}
/* ─── ROUND 20B · B4 · NOTHING ON THIS SURFACE MIMES ────────────────────────
   ⛔ **`walk` already enforces the rule over the tree** — every `ActBtn` passes
   `onAct` or `records`, never neither and never both. **What this asserts is
   the surface-level half: the tab a member now arrives at SAYS, before any
   press, that its acts write and move nothing.** *The sentence is the product's
   own — `records` renders "nothing has moved yet" after a press, and this is
   the same claim where it can be read first.* */
if (!honest) {
  console.log(`    ✗  Pantara Studio offers acts and does not say they move nothing yet\n`);
  console.log(`  ⛔ A TAB THAT LOOKS THIS CONFIDENT AND WRITES NOTHING IS TELLING A MEMBER A LIE.\n`);
  process.exit(1);
}
console.log(`    ✓  and it says, before any press, that its acts write and move nothing yet`);
console.log("");
process.exit(0);
