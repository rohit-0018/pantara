/* ─── drive-tag.mjs — THE WIRE'S §15, TAGGING THE ANALYST IN THE FEED ────────

   "A member tags Pantara Analyst in a post or a reply and it answers IN PLACE,
   from the record, UNDER THE CONSENT AND VISIBILITY RULES IT OBEYS ELSEWHERE."

   The last clause is the one worth driving, and it is the one a screenshot
   cannot show. The Society's §10 says what "elsewhere" means — the Analyst
   tagged in a room reads only that room — so the same tag, typed into a public
   post and into a room post, must read two different sets of rows and SAY SO.
   A leak here would print a true sentence and still be a leak.

   Run with the dev server up:  node scripts/drive-tag.mjs
*/
import { chromium } from "playwright";
import { createJiti } from "jiti";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const jiti = createJiti(import.meta.url, { interopDefault: true });
const { rowsIn } = await jiti.import("../src/lib/ask.ts");
const { SOCIETIES } = await jiti.import("../src/lib/seed.ts");

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });

/* ⛔ BOTH SCOPES ARE DRIVEN ON THE SAME SURFACE, AND THE FIRST VERSION DROVE
   /society INSTEAD — which renders its own message list and has no PostCard on
   it at all, so it reported "no reply control on the feed" and proved nothing.
   The Wire carries room posts too: 141 public and 8 scoped to five rooms. A
   room post IN THE FEED is exactly the case the visibility clause is about,
   because it is the one where the two answers sit inches apart. */
async function tag(pick, question, what) {
  await p.goto(`${BASE}/wire`, { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const opened = await p.evaluate((wantRoom) => {
    const arts = [...document.querySelectorAll("article[data-audience]")]
      .filter((a) => a.querySelector('button.act[aria-label="reply"]'));
    const art = arts.find((a) =>
      wantRoom ? a.getAttribute("data-audience") !== "everyone"
               : a.getAttribute("data-audience") === "everyone");
    const r = art?.querySelector('button.act[aria-label="reply"]');
    if (!r) return false;
    r.scrollIntoView({ block: "center" });
    r.click(); return true;
  }, pick === "room");
  if (!opened) return console.log(`  ✗ ${what} — no reply control on the feed`);
  await p.waitForTimeout(500);

  const says = await p.evaluate(() => document.querySelector(".an-tag > span")?.textContent ?? "");
  const label = await p.evaluate(() => document.querySelector(".an-tag-go")?.textContent ?? "");
  console.log(`\n  ${what}`);
  console.log(`    control: "${label}"  ·  ${says}`);

  /* press the tag rather than typing the handle — the reach rule */
  await p.evaluate(() => document.querySelector(".an-tag-go").click());
  await p.waitForTimeout(300);
  await p.evaluate((q) => {
    const t = document.querySelector('textarea[aria-label="Your reply"]');
    const set = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
    set.call(t, t.value + " " + q);
    t.dispatchEvent(new Event("input", { bubbles: true }));
  }, question);
  await p.waitForTimeout(250);
  const boxed = await p.evaluate(() => document.querySelector('textarea[aria-label="Your reply"]').value);
  console.log(`    typed:   "${boxed}"`);

  await p.evaluate(() => [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Reply").click());
  await p.waitForTimeout(700);

  const ans = await p.evaluate(() => {
    const el = document.querySelector(".an-ans");
    return el ? {
      body: el.querySelector(".an-ans-body")?.textContent ?? "",
      scope: el.querySelector(".an-ans-scope")?.textContent ?? "",
      prov: [...el.querySelectorAll(".an-ans-prov b")].map((x) => x.textContent),
    } : null;
  });
  if (!ans) return console.log("    ✗ nothing answered in place");
  console.log(`    answer:  ${ans.body.split("\n")[0].slice(0, 96)}`);
  console.log(`    scope:   ${ans.scope}`);
  console.log(`    rows:    ${ans.prov.join(" | ") || "(none)"}`);
  return ans;
}

console.log(`\n  THE TWO ROW SETS, BEFORE ANYTHING IS DRIVEN`);
const pub = rowsIn("public").length;
const soc = SOCIETIES[0];
const room = rowsIn({ society: soc.id }).length;
console.log(`    public: ${pub} jobs   ·   ${soc.name}: ${room} jobs   ·   ${pub === room ? "✗ IDENTICAL" : "✓ different"}`);

const a = await tag("public", "what does Legal cost", "ON A PUBLIC POST");
const c = await tag("room", "what does Legal cost", "ON A POST SCOPED TO A ROOM");

console.log(`\n  THE CLAUSE THAT MATTERS`);
if (a && c) {
  console.log(`    ${a.scope !== c.scope ? "✓" : "✗"} the same question names a different row set in each place`);
  console.log(`    ${/posted in the open/.test(a.scope) ? "✓" : "✗"} the public answer says a room's jobs stayed in the room`);
  console.log(`    ${/issued inside .* and nothing outside it/.test(c.scope) ? "✓" : "✗"} the room answer names the room it read and nothing else`);
}
console.log();
await b.close();
