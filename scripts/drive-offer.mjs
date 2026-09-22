/* ─── drive-offer.mjs — THE CLERK'S §1, THE ACCEPTANCE EVENT, DRIVEN ─────────

   The objective is ONE TERMINAL DECISION whose acceptance does three things to
   the job in one transaction. So the things to check are the ones a screenshot
   of a happy path never shows:

     ① the confirmation names ALL FOUR consequences with real figures, and the
        fourth one — the other offers closing — names the people it lands on;
     ② the receipt afterwards says the SAME figures the confirmation said;
     ③ there is exactly ONE control per offer. A Decline beside each Accept
        would mean you may decline three and leave the fourth open, which is
        the thing "one terminal decision" forbids;
     ④ and it survives a reload, because an event that evaporates was a boolean.

   Run with the dev server up:  node scripts/drive-offer.mjs
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

/* ⛔ DS-0129 IS THE PLAIN CASE AND LE-0136 IS THE ASSEMBLED ONE. The Market's
   §13 adds an ENGAGEMENT over several jobs with one acceptance, so the driver
   runs both: a desk with four single-job offers, and a desk whose first offer
   takes three jobs at once. */
const JOB = process.argv[2] ?? "DS-0129";
const B = `${BASE}/brick/${JOB}`;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await ctx.newPage();

await p.goto(B, { waitUntil: "networkidle" });
await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(900);

const rows = await p.$$eval(".of-row", (rs) => rs.map((r) => ({
  who: r.querySelector(".of-head")?.innerText.split("\n")[0],
  price: r.querySelector(".of-price")?.textContent,
  terms: r.querySelector(".of-terms")?.textContent,
  engagement: r.querySelector(".of-eng")?.innerText.replace(/\n/g, " · ") ?? "",
  controls: [...r.querySelectorAll("button")].map((x) => x.textContent.trim()),
})));
console.log(`\n  ON /brick/${JOB} — ${rows.length} offers`);
for (const r of rows) console.log(`    ${r.who.padEnd(20)} ${r.price.padStart(9)}   ${r.terms}${r.engagement ? `\n      ↳ ${r.engagement}` : ""}`);
const eng = rows.filter((r) => r.engagement);
if (eng.length) {
  console.log(`\n    ✓ ${eng.length} engagement on this desk, and it says so before its price is read`);
  console.log(`    ${eng.every((r) => r.controls.length === 1) ? "✓" : "✗"} it takes the SAME one control — a single acceptance path, not a second one`);
}

/* ③ one control each */
const many = rows.filter((r) => r.controls.length !== 1);
console.log(`\n    ${many.length === 0 ? "✓" : "✗"} one control per offer, and it is Accept — ${[...new Set(rows.flatMap((r) => r.controls))].join(", ")}`);

/* ① the confirmation */
await p.evaluate(() => document.querySelectorAll(".of-go")[1].click());
await p.waitForTimeout(600);
const cons = await p.$$eval(".of-ask .of-cons li", (ls) => ls.map((l) => ({
  what: l.querySelector("b").textContent, detail: l.querySelector("span").textContent })));
console.log(`\n  THE CONFIRMATION — ${cons.length} consequences`);
for (const c of cons) console.log(`    · ${c.what}\n        ${c.detail}`);
const fourth = cons[cons.length - 1];
console.log(`\n    ${cons.length === 4 ? "✓" : "✗"} all four are stated before the press`);
console.log(`    ${/offers? close/.test(fourth.what) ? "✓" : "✗"} the fourth is the one that lands outside the transaction`);
console.log(`    ${/hear nothing/.test(fourth.detail) ? "✓" : "✗"} and it names the people, not a count`);

/* ⛔ AND THE LINE FOR THE THREE IT LANDS ON. The fourth consequence has to
   change as it is typed, or the field is decoration bolted on beside a
   sentence that was already written. */
await p.evaluate(() => {
  const i = document.querySelector(".of-reason input");
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  setter.call(i, "Signe has the shortest window and I need it before the audit.");
  i.dispatchEvent(new Event("input", { bubbles: true }));
});
await p.waitForTimeout(400);
const withLine = await p.evaluate(() =>
  document.querySelector(".of-ask .of-cons li:last-child span")?.textContent ?? "");
console.log(`\n  WITH A LINE TYPED — ${withLine}`);
console.log(`    ${/carrying your line/.test(withLine) ? "✓" : "✗"} the fourth consequence changed as it was typed`);

/* ② press it, and the receipt must repeat the figures */
await p.evaluate(() => [...document.querySelectorAll(".of-yes")][0].click());
await p.waitForTimeout(800);
const receipt = await p.evaluate(() => document.querySelector(".of-event")?.innerText ?? "");
console.log(`\n  THE RECEIPT\n${receipt.split("\n").map((l) => "    " + l).join("\n")}`);
const same = cons.every((c) => receipt.includes(c.detail.slice(0, 40)));
console.log(`\n    ${same ? "✓" : "✗"} the receipt states the same four, with the same figures`);
console.log(`    ${/Closed by the same press/.test(receipt) ? "✓" : "✗"} the closed offers stay on the event with their reason`);

/* ④ and it survives */
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(900);
const after = await p.evaluate(() => ({
  event: !!document.querySelector(".of-event"),
  list: document.querySelectorAll(".of-row").length,
}));
console.log(`\n  RELOADED — ${after.event ? "✓" : "✗"} the event is still there, and the list is gone (${after.list} rows)\n`);

await p.evaluate(() => localStorage.removeItem("pantara.clerk.accepted.v1"));
await b.close();
