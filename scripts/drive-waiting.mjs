/* ─── drive-waiting.mjs — §M8's DEMAND PUBLICATION, DRIVEN AS A PERSON ───────

   The objective is a SIGNAL, and a signal is only real if somebody who is not
   you can read it somewhere you did not put it. So this never types a URL it
   was not handed: it opens `/network`, finds a stuck job, reads what the
   control promises, presses it, then CLICKS THE LINK the confirmation offers
   and checks the signal is on the market with the fact the wall cannot carry —
   who is held up and what is queued behind it.

   Run with the dev server up:  node scripts/drive-waiting.mjs
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await ctx.newPage();

await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
await p.evaluate(() => localStorage.removeItem("pantara.network.demand.v1"));
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(900);

const controls = await p.$$("button:has-text('Say you are waiting')");
console.log(`\n  ON /network — ${controls.length} stuck jobs offer it`);
if (!controls.length) { console.log("    ✗ nothing to publish"); await b.close(); process.exit(1); }

/* ① what it promises */
await controls[0].click();
await p.waitForTimeout(500);
const says = await p.evaluate(() => document.querySelector(".wt-ask span")?.textContent);
const job = await p.evaluate(() => {
  const ask = document.querySelector(".wt-ask");
  const card = ask?.closest('[style*="var(--color-sunk)"]') ?? ask?.parentElement?.parentElement;
  return card?.innerText?.split("\n")[0] ?? "";
});
console.log(`\n  THE JOB — ${job}`);
console.log(`  IT PROMISES — ${says}`);
const reach = Number((says.match(/the (\d+) people/) ?? [, 0])[1]);
const behind = Number((says.match(/that (\d+) more jobs sit/) ?? [, says.includes("another job sits") ? 1 : 0])[1]);
console.log(`    reads as: ${reach} people, ${behind} behind`);

/* ② press it */
await p.evaluate(() => [...document.querySelectorAll(".wt-ask button")]
  .find((x) => x.textContent.trim() === "Say it").click());
await p.waitForTimeout(600);
const said = await p.evaluate(() => document.querySelector(".wt-said")?.innerText?.replace(/\n/g, " "));
console.log(`\n  AFTER THE PRESS — ${said}`);
console.log(`    ${said ? "✓" : "✗"} the control became a statement with a door in it`);

/* ③ CLICK the door. No URL typed. */
await Promise.all([
  p.waitForNavigation({ waitUntil: "networkidle" }),
  p.evaluate(() => document.querySelector(".wt-said a").click()),
]);
await p.waitForTimeout(1100);
console.log(`\n  FOLLOWED THE LINK — ${p.url()}`);

const panel = await p.evaluate(() => {
  const el = document.querySelector(".wt-here");
  return el ? { text: el.innerText.replace(/\n/g, " · "), rows: el.querySelectorAll(".wt-row").length } : null;
});
console.log(`    ${panel ? "✓" : "✗"} the signal is on the market: ${panel ? panel.text : "NOTHING THERE"}`);

/* ④ the fact the wall cannot carry */
if (panel) {
  const hasQueue = /behind it/.test(panel.text) || behind === 0;
  const hasWho = /held up by it/.test(panel.text);
  console.log(`    ${hasWho ? "✓" : "✗"} it names who is held up`);
  console.log(`    ${hasQueue ? "✓" : "✗"} it states the queue behind it`);
}

/* ⑤ and taking it down removes it from the market too */
await p.goto(`${BASE}/network`, { waitUntil: "networkidle" });
await p.waitForTimeout(900);
await p.evaluate(() => document.querySelector(".wt-undo").click());
await p.waitForTimeout(500);
await p.goto(`${BASE}/market?d=RS`, { waitUntil: "networkidle" });
await p.waitForTimeout(900);
const gone = await p.evaluate(() => !document.querySelector(".wt-here"));
console.log(`\n  TOOK IT DOWN — ${gone ? "✓" : "✗"} the market no longer carries it\n`);

await b.close();
