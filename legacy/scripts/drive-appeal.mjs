/* ─── drive-appeal.mjs — TRUST §7, WALKED FROM THE SIGNED-IN ACCOUNT ─────────

   ⛔ AND THIS ONE REPORTS A THING IT CANNOT DO, WHICH IS THE POINT OF KEEPING
   IT. `ines` is restricted by nothing, removed by nothing, and the one dispute
   she is party to sits at `evidence` with no decider — so there is no decision
   on this record she may appeal, and no amount of building changes that. The
   window, the reviewer and all three verdicts are on the page and are checked
   here; the press is not, and the run says so rather than passing quietly.

   What IS checked, and none of it needs her to be a party:

     ① every decision states its own window — days left and the date it shuts,
        or how long ago it shut. A window nobody can read is not a window;
     ② no decision carries two appeals. "One appeal" is a rule or it is a word;
     ③ a reviewer is never the person who decided it and never a party to it.
        That is the condition the whole objective turns on, and it is checked
        across the WHOLE record rather than on the one row that is visible.

   Run with the dev server up:  node scripts/drive-appeal.mjs
*/
import { chromium } from "playwright";
import { createJiti } from "jiti";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const jiti = createJiti(import.meta.url, { interopDefault: true });
const A = await jiti.import("../src/lib/appeal.ts");
const { ME, MEMBER_BY_HANDLE } = await jiti.import("../src/lib/seed.ts");

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
await p.goto(`${BASE}/trust`, { waitUntil: "networkidle" });
await p.waitForTimeout(900);

const rows = await p.$$eval("[data-appeal]", (rs) => rs.map((r) => ({
  id: r.getAttribute("data-appeal"),
  head: r.querySelector(".ap-head b")?.textContent ?? "",
  window: r.querySelector(".ap-win")?.textContent ?? "",
  verdict: r.querySelector(".ap-theirs, .ap-no-go b, .ap-had span, .ap-go")?.textContent?.trim() ?? "",
})));

console.log(`\n  ON /trust — ${rows.length} decisions anybody could appeal`);
for (const r of rows) console.log(`    ${r.head.slice(0, 46).padEnd(48)} ${r.window.padEnd(30)} ${r.verdict.slice(0, 46)}`);

/* ① every row states its window */
const noWindow = rows.filter((r) => !/\d+ (day|days) (left|ago)/.test(r.window));
console.log(`\n    ${noWindow.length === 0 ? "✓" : "✗"} every decision states how much of its window is left`);

/* ② one appeal each */
const ds = A.decisions(), aps = A.seededAppeals();
const twice = ds.filter((d) => aps.filter((a) => a.against === d.id).length > 1);
console.log(`    ${twice.length === 0 ? "✓" : "✗"} no decision carries two appeals — ${aps.length} raised against ${ds.length}`);

/* ③ the different reviewer, across the whole record */
const bad = ds.filter((d) => {
  const rev = A.reviewerFor(d);
  return !rev || rev === d.decidedBy || d.parties.includes(rev);
});
console.log(`    ${bad.length === 0 ? "✓" : "✗"} a reviewer is never the decider and never a party (${ds.length} checked)`);
if (bad.length) for (const d of bad) console.log(`        ✗ ${d.id} → ${A.reviewerFor(d)}`);

/* and the one it cannot do, said out loud */
const yours = ds.filter((d) => d.subject === ME);
const controls = await p.$$eval(".ap-go", (b) => b.length);
console.log(`\n  WHAT THIS ACCOUNT CANNOT DO`);
console.log(`    ${MEMBER_BY_HANDLE[ME].name} is the subject of ${yours.length} of ${ds.length} decisions, so ${controls} raise controls render.`);
console.log(`    ${controls === yours.length ? "✓" : "✗"} the control appears on exactly the rows that are hers, and on no others`);
const said = await p.evaluate(() => document.querySelector(".ap-rule")?.textContent ?? "");
console.log(`    ${/none of them is yours/.test(said) ? "✓" : "✗"} the page says why, once, at the top: "${said.split(". ").pop().trim()}"`);

await b.close();
