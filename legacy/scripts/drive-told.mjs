/* ─── drive-told.mjs — §① "TELL, DON'T ASK", DRIVEN IN THE ROOM ──────────────

   His ruling has two halves and only one of them is a deletion:

     Q1  NO PERMISSION IS REQUESTED FROM THE OTHER PARTY. EVER. So there must
         be nothing on any of these surfaces that waits on somebody, and no
         copy that says the Clerk stays off unless both agree.
     Q2  BUT THE OTHER SIDE IS TOLD, IN THE CALL, AND CAN LEAVE — visibly and
         persistently. **Notice is not permission**, and a notice that only
         appears inside a drawer somebody has to open is not notice.

   ⛔ THE SECOND IS THE ONE WORTH DRIVING, because it is the one that can be
   quietly wrong. A retraction shows up as absent words; a notice shows up only
   if you turn the thing on and look at the room rather than at the panel.

   Run with the dev server up:  node scripts/drive-told.mjs
*/
import { chromium } from "playwright";
import { BASE, aim } from "./_base.mjs";
/* ⛔ ROUND 19 · S5 · a gate aimed elsewhere says so before it says anything else. */
await aim();

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });

/* ── Q1 · nothing asks, anywhere ─────────────────────────────────────────── */
const ASKS = [
  /stays off unless both/i,
  /Waiting on [A-Z]/,
  /both consented/i,
  /on consent from both parties/i,
  /agreed too/i,
];
console.log("\n  Q1 · NOTHING ON THESE SURFACES ASKS THE OTHER PARTY");
for (const route of ["/workroom", "/call/call-15", "/clerk"]) {
  await p.goto(BASE + route, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  const text = await p.evaluate(() => document.body.innerText);
  const hits = ASKS.filter((re) => re.test(text)).map((re) => String(re));
  console.log(`    ${hits.length === 0 ? "✓" : "✗"} ${route.padEnd(16)} ${hits.join(" · ") || "no permission language"}`);
}

/* ── Q2 · the notice, in the room, persistent ──────────────────────────────
   ⚑ ON `/workroom`, NOT `/call/[id]`. The live room with the Scribe in it is
   rendered by the Workroom; the call's own page carries the record of a call
   rather than the call. The first version of this driver asked `/call/call-15`
   and reported three failures that were all its own address. */
await p.goto(`${BASE}/workroom`, { waitUntil: "networkidle" });
await p.waitForTimeout(900);

const before = await p.evaluate(() => !!document.querySelector(".cr-told"));
console.log(`\n  Q2 · THE NOTICE`);
console.log(`    ${!before ? "✓" : "✗"} nothing is claimed while nothing is being written`);

/* open the Scribe and turn it on — the way a person would */
await p.evaluate(() => document.querySelector(".scribe-tab")?.click());
await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector(".scribe-switch")?.click());
await p.waitForTimeout(600);

const told = await p.evaluate(() => {
  const el = document.querySelector(".cr-told");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { text: el.innerText.replace(/\s+/g, " "), top: Math.round(r.top), visible: r.height > 0 };
});
console.log(`    ${told ? "✓" : "✗"} it appears in the ROOM, not only in the drawer`);
if (told) console.log(`        “${told.text}”`);

/* ⛔ AND IT SURVIVES THE DRAWER BEING SHUT, which is the whole difference
   between a notice and a thing somebody happened to be looking at. */
await p.evaluate(() => document.querySelector(".scribe-tab")?.click());
await p.waitForTimeout(500);
const stillThere = await p.evaluate(() => !!document.querySelector(".cr-told"));
console.log(`    ${stillThere ? "✓" : "✗"} it is still there with the Scribe's panel shut`);

/* ── Q3 · leaving says what it does ──────────────────────────────────────── */
const leave = await p.evaluate(() => {
  const btns = [...document.querySelectorAll("button, a")];
  const join = btns.find((x) => x.textContent.trim() === "Join");
  if (join) join.click();
  return true;
});
void leave;
await p.waitForTimeout(500);
const label = await p.evaluate(() =>
  [...document.querySelectorAll("button, a")].map((x) => x.textContent.trim()).find((t) => t.startsWith("Leave")) ?? "");
console.log(`\n  Q3 · LEAVING`);
console.log(`    ${/notes already taken stay/.test(label) ? "✓" : "✗"} the control says what it does: “${label}”`);

/* ── Q4 · the two Clerks are named apart ──────────────────────────────────
   ⛔ AND IT IS CHECKED WITH THE DRAWER SHUT, which is how the fault was found.
   The note-taker's "Notes are not the contract" lived inside a panel that is
   closed by default, so the one sentence that stops a member believing a call
   committed them to something was a click away from invisible. */
const apart = await p.evaluate(() => {
  const band = document.querySelector(".cr-told")?.innerText ?? "";
  const t = document.body.innerText;
  return {
    document: /The document, not the note-taker/i.test(t),
    inBand: /Notes are not a contract/i.test(band),
    signsAt: !!document.querySelector('.cr-told a[href="/clerk"]'),
  };
});
console.log(`\n  Q4 · THE TWO CLERKS`);
console.log(`    ${apart.document ? "✓" : "✗"} the contract door says it is the document, not the note-taker`);
console.log(`    ${apart.inBand ? "✓" : "✗"} the distinction is in the band, with the drawer shut`);
console.log(`    ${apart.signsAt ? "✓" : "✗"} and it names where signing actually happens\n`);

await b.close();
