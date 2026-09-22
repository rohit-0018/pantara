/* ─── drive-places.mjs — §③ PLACES, NEVER POSITION ───────────────────────────

   ⛔ THE CLAIM THIS SECTION MAKES IS A NEGATIVE ONE, AND A NEGATIVE CLAIM IS
   THE KIND THAT ROTS QUIETLY. `/premium` promises no match, search result or
   board moves because somebody paid — so the thing to drive is not that the
   perk appears, it is that THE ORDER DID NOT CHANGE while it did.

   Run with the dev server up:  node scripts/drive-places.mjs
*/
import { chromium } from "playwright";
import { createJiti } from "jiti";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();
const jiti = createJiti(import.meta.url, { interopDefault: true });
const { BRICKS, MEMBER_BY_HANDLE, ME } = await jiti.import("../src/lib/seed.ts");
const P = await jiti.import("../src/lib/places.ts");
const B = await jiti.import("../src/lib/board.ts");

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });

/* ── Q8 · a job is in more lists, and the list says so ───────────────────── */
console.log("\n  Q8 · MORE PLACES");
const read = async (d) => {
  await p.goto(`${BASE}/market?d=${d}`, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  return p.evaluate(() => {
    const h = [...document.querySelectorAll("h2")].find((x) => /^\d+ jobs?$/.test(x.textContent.trim()));
    const sub = h?.parentElement?.innerText ?? "";
    /* ⛔ A ROW IS THE CARD'S OWN DOOR, SCOPED TO THE WALL — AND THIS READ WAS
       WRONG TWICE BEFORE IT WAS RIGHT, IN BOTH DIRECTIONS.

         `.card-link .fig`              → 38 on a wall of 12, because a lead
                                          card prints the codes of three OTHER
                                          jobs as comparables and those are
                                          `.fig` too. The denominator was the
                                          product's cross-references.
         `a.stretch` across the page    → 20, because the shelf above the wall
                                          is made of the same cards.

       The wall is the SECTION its own "N jobs" heading sits in, and a row is a
       stretched anchor inside it. 12 rows, 12 anchors, and the heading agrees —
       which is the check that says the denominator is the right one. */
    let sec = h;
    while (sec && sec.querySelectorAll('a.stretch[href^="/brick/"]').length < 2) sec = sec.parentElement;
    const codes = (sec ? [...sec.querySelectorAll('a.stretch[href^="/brick/"]')] : [])
      .map((a) => a.getAttribute("href").split("/").pop())
      .filter((t) => /^[A-Z]{2}-\d{4}$/.test(t));
    return { count: Number(h?.textContent.trim().split(" ")[0] ?? 0), sub, codes };
  });
};
const sc = await read("SC");
const says = /here through a venture that reaches this field/.test(sc.sub);
/* ⛔ AND THE DENOMINATOR IS CHECKED AGAINST THE PAGE'S OWN HEADING, so this
   read can never silently drift again. A wall over sixty rows is truncated and
   SAYS SO — "Showing 60 of 62" — so the heading may legitimately exceed what is
   on screen; below sixty it may not. */
const honest = sc.count === sc.codes.length || sc.count > 60;
console.log(`    ${sc.count > 0 && honest ? "✓" : "✗"} /market?d=SC lists ${sc.count} jobs, and ${sc.codes.length} rows were read`);
console.log(`    ${says ? "✓" : "✗"} and says how many are here through a venture`);

/* ⛔ THE NEGATIVE CLAIM, AND THE FIRST VERSION OF THIS TEST WAS WRONG.
   It asserted the wall is in descending `opens` and failed — correctly, because
   `§FB1` TETHERS same-block cards together AFTER the sort, for a reason that
   has nothing to do with tier. Testing "is it sorted" tested a rule the product
   does not have.

   The claim is narrower and sharper: A PAID PLACE IS NOT A PAID POSITION. Every
   row that arrived through a venture was issued by a paying tier — standard
   members get none — so if tier bought position, those rows would cluster at
   the top. They must instead be scattered through the list exactly as their
   `opens` put them. */
const shown = sc.codes.map((c) => BRICKS.find((x) => x.code === c)).filter(Boolean);
const extra = shown.filter((x) => x.domain !== "SC");
const positions = extra.map((x) => shown.indexOf(x));
const median = positions.length ? positions.sort((a, z) => a - z)[Math.floor(positions.length / 2)] : -1;
const topQuarter = shown.length / 4;
console.log(`    ${extra.length} of ${shown.length} rows arrived through a venture · median position ${median}`);
console.log(`    ${extra.length === 0 || median >= topQuarter ? "✓" : "✗"} they are not clustered at the top — a place is not a position`);

/* and the comparator itself names no tier, which is the claim at the source */
const { readFileSync } = await import("node:fs");
const mkSrc = readFileSync("src/app/market/page.tsx", "utf8");
const cmp = mkSrc.slice(mkSrc.indexOf("rows = rows.sort("), mkSrc.indexOf("rows = rows.sort(") + 320);
console.log(`    ${!/tier|places|PLACES/.test(cmp) ? "✓" : "✗"} the sort comparator reads no tier`);

/* ── the perk and the refusal are both computed, not written ─────────────── */
const mine = BRICKS.find((x) => x.issuer === ME && x.venture);
const theirs = BRICKS.find((x) => x.venture && (MEMBER_BY_HANDLE[x.issuer]?.tier ?? "standard") !== "standard");
console.log(`\n    standard (${ME}) → ${P.placesSays(mine)}`);
console.log(`    operator      → ${P.placesSays(theirs)}`);
const capped = /your tier lists one at a time/.test(P.placesSays(mine));
console.log(`    ${capped ? "✓" : "✗"} the cap is stated to the member it binds, not only the perk to the one it helps`);

/* ── Q9 · the eight promises are still in print ──────────────────────────── */
await p.goto(`${BASE}/premium`, { waitUntil: "networkidle" });
await p.waitForTimeout(800);
const prem = await p.evaluate(() => document.body.innerText);
console.log(`\n  Q9 · NOTHING LIFTED`);
for (const [what, re] of [
  ["no match, search result or board moves", /No match, search result or board moves/],
  ["no category opens because you paid", /No category opens because you paid/],
  ["money buys capacity", /Money buys capacity/i],
  ["and the new perk names its own limit", /More places is not a better place/],
]) console.log(`    ${re.test(prem) ? "✓" : "✗"} ${what}`);

/* ── Q10 · the new depth is gated, the old depth is not ──────────────────── */
await p.goto(`${BASE}/consensus`, { waitUntil: "networkidle" });
await p.waitForTimeout(900);
const cons = await p.evaluate(() => ({
  board: !!document.querySelector('section[aria-label="Settlements by field and month"]'),
  across: !!document.querySelector("#across"),
  bones: !!document.querySelector("#across svg, #across [class*=bone]") ||
    (document.querySelector("#across")?.innerText ?? "").includes("Operator opens it"),
  blank: (document.querySelector("#across")?.innerText ?? "").trim().length < 40,
}));
console.log(`\n  Q10 · NEW DEPTH GATED, OLD DEPTH FREE (this account is ${MEMBER_BY_HANDLE[ME].tier ?? "standard"})`);
console.log(`    ${cons.board ? "✓" : "✗"} the board is still here and still open — gating it would have retracted something`);
console.log(`    ${cons.across ? "✓" : "✗"} the new cross-platform reading is on the page`);
console.log(`    ${cons.bones && !cons.blank ? "✓" : "✗"} and its locked state shows the shape of what is withheld, not a blank`);

/* ⛔ AND THE READING ITSELF, CHECKED AGAINST THE RECORD RATHER THAN THE PAGE */
const rows = B.valueAgainstWork();
const sums = rows.reduce((s, r) => s + r.gbpShare, 0);
console.log(`\n    ${Math.abs(sums - 1) < 0.01 ? "✓" : "✗"} the money shares sum to 100% (${(sums * 100).toFixed(1)}%)`);
console.log(`    ${B.ubiquitous().length >= 10 ? "✓" : "✗"} and the refusal is true: ${B.ubiquitous().length} of 12 fields are in nine ventures out of ten\n`);

await b.close();
