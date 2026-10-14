/* ─── ROUND 29 · N4 · A PERSON IS REACHABLE FROM WHERE YOU SEE THEM ─────────

   ⛔ **THE ROW'S END:** *"a member who sees a person named or pictured anywhere
   can reach that person's record from where they saw them — and where a row
   deliberately opens something else, the person is still reachable without
   leaving it."*

   > # ⛔ **THE TEST IS NOT "IS THE FACE INSIDE A LINK". THE ROW SAYS SO IN ITS OWN THIRD TRAP:**
   > *"THE WHOLE-ROW DOOR IS OFTEN CORRECT: on a project row the faces sit inside
   > a link to the project, and that is right. **This row must not turn every
   > card into a name-door.**"*
   > ⚑ *So a face inside an anchor can still be a fault — if that anchor goes to
   > the JOB — and a face inside no anchor at all can be perfectly fine, if the
   > name beside it is a door.* **The question is whether THAT PERSON is
   > reachable from where you are standing.**

   ⛔ **SO IT ASKS FOR A LINK TO `/record/<that handle>` WITHIN THE THING THE FACE
   SITS IN**, walking up a bounded number of ancestors — a row, a card, a list
   item — and not the whole document. *An unbounded search would find the rail
   and report the entire product reachable, which is the instrument describing
   itself.*

   ⚑ **AND IT COULD NOT BE WRITTEN AT ALL UNTIL THE FACE SAID WHOSE IT WAS.**
   *A first attempt guessed at the markup, matched ZERO elements on ten routes,
   and would have printed a pass.* **`components/Picture.tsx` now stamps
   `data-who` for exactly this reason, and its header says so.**

   Run with the dev server up:  npm run reachable                            */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "reachable", every: 20 });
const browser = await chromium.launch();

/* the routes a member meets other people on. ⚑ Not every route: this is about
   where PEOPLE are drawn, and a settings page with no faces proves nothing. */
const ROUTES = ["/", "/work", "/wire", "/inbox", "/market", "/projects",
  "/network", "/workroom", "/race", "/societies", "/consensus"];

/* how far up to look for the door. A face sits inside a row, a card or a list
   item; six is past all three and short of the page. */
const REACH = 6;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(900);
};

const A = await signIn(browser);
const c = await browser.newContext({ viewport: { width: 1440, height: 1200 } });
await c.addCookies(A);
const p = await c.newPage();

const rows = [];
for (const r of ROUTES) {
  B.spend(r);
  await p.goto(`${BASE}${r}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await settle(p);
  const got = await p.evaluate(({ REACH, me }) => {
    const out = { n: 0, lost: [], selfOnly: 0, stacked: 0 };
    for (const f of document.querySelectorAll("[data-who]")) {
      const who = f.getAttribute("data-who");
      if (!who) continue;
      out.n++;
      /* ⚑ THE RAIL'S OWN "You" IS NOT A FINDING. *It is chrome, it is on every
         route, and it already links to your own record — counting it eleven
         times would drown the routes that have a real fault.* */
      if (f.closest("aside.rail")) { out.n--; continue; }
      /* ⛔ AND TWO MORE THE FIRST MEASUREMENT GOT WRONG, BOTH FOUND BY LOOKING
         AT ONE FACE INSTEAD OF AT THE TOTAL.
         **YOUR OWN FACE IS NOT A FINDING.** *The Wire's composer draws it on the
         button that opens the box; you know who you are, and a door to your own
         record from your own composer is not what this row is about.*
         **A FACE INSIDE A `<button>` IS A CONTROL, NOT A PORTRAIT.** *It already
         does something when pressed, and the row's third trap is precisely that
         this must not turn every control into a name-door.* */
      if (who === me) { out.selfOnly++; out.n--; continue; }
      if (f.closest("button")) { out.n--; continue; }
      /* ⛔ A DECLARED STACK, AND IT IS COUNTED RATHER THAN PASSED OVER. *A
         constellation of members on a card is one object meaning "these
         people"; what it owes a reader is the LIST, which the card opens onto.*
         **It must still be inside a door — a stack that leads nowhere at all is
         the original fault wearing a declaration.** */
      if (f.hasAttribute("data-stack")) {
        if (f.closest("a[href]")) { out.stacked++; out.n--; continue; }
        out.lost.push({ who, near: "a declared stack that is inside no door at all" });
        continue;
      }
      let el = f, found = false;
      for (let i = 0; i <= REACH && el; i++) {
        if (el.matches?.(`a[href^="/record/${who}"]`)) { found = true; break; }
        if (el.querySelector?.(`a[href^="/record/${who}"]`)) { found = true; break; }
        el = el.parentElement;
      }
      if (!found) {
        const box = f.closest("li, tr, article, section, div");
        out.lost.push({ who, near: (box?.innerText ?? "").trim().replace(/\s+/g, " ").slice(0, 64) });
      }
    }
    return out;
  }, { REACH, me: A.handle });
  rows.push({ r, ...got });
}
await browser.close();

const faces = rows.reduce((t, x) => t + x.n, 0);
const lost = rows.reduce((t, x) => t + x.lost.length, 0);

const stacked = rows.reduce((t, x) => t + x.stacked, 0);
console.log(`\n  REACHABLE — ${faces} faces drawn across ${ROUTES.length} routes` +
  (stacked ? `, and ${stacked} more in a declared stack whose card is the door` : "") + `\n`);
for (const x of rows) {
  const bad = x.lost.length;
  console.log(`    ${bad === 0 ? "✓" : "⛔"}  ${x.r.padEnd(12)} ${String(x.n).padStart(3)} faces · ${String(bad).padStart(3)} cannot reach the person`);
}
if (lost) {
  console.log(`\n  ⛔ ${lost} face(s) draw a person nobody can get to from where they are drawn\n`);
  const seen = new Set();
  for (const x of rows) for (const l of x.lost.slice(0, 3)) {
    const k = `${x.r}|${l.near.slice(0, 28)}`;
    if (seen.has(k)) continue; seen.add(k);
    console.log(`    ${x.r} — @${l.who}\n        “${l.near}”`);
  }
}
console.log("");

if (SELFTEST) {
  /* ⛔ THE INJURY IS THE MEASUREMENT ITSELF: a run that finds NO faces is the
     shape the first draft of this gate had, and it must never read as a pass. */
  const measurable = faces > 20;
  console.log(`  SELFTEST — the instrument found ${faces} faces. ${measurable ? "✓ it is measuring something" : "⛔ IT MATCHED NOTHING, WHICH IS NOT A PASS"}\n`);
  process.exit(measurable && lost === 0 ? 0 : 1);
}
if (faces < 20) { console.log("  ⛔ COULD NOT MEASURE — fewer than twenty faces on eleven routes.\n"); process.exit(2); }
if (lost) process.exit(1);
console.log("  Every person drawn is a person you can get to.\n");
process.exit(0);
