/* ─── ROUND 37 · N1 · NOTHING BINDS A MEMBER TO AN ACCOUNT NOBODY CAN ANSWER FOR ─

   ⛔ **THE LAUNCH BLOCKER, AND IT IS NOT A DISPLAY FAULT. BETA MOVES REAL MONEY.**

   > *A stranger who joined this morning and entered their one-time code could
   > press one control and take any of **41 open jobs worth £3,801,840**, the
   > largest issued by an account with no credentials row — an account that can
   > never sign in and can therefore never tick.* **The job reaches `held`, then
   > `delivered`, and stops there for ever: no settlement, no standing, and a
   > stated price nobody can pay.** *There is no third party who can close it.*

   ⛔ **AND IT DRIVES THE ACT, NOT THE SCREEN.** *`takeRefusals` already refuses a
   society-scoped job on the page while `takeJob`'s statement had no matching
   clause — so a refusal that only removes a button is not this row.* **This
   joins at the door for real, then re-issues the act's own request against a
   job the page never offered.**

   ⛑ **AND IT PROVES THE EXIT IS STILL OPEN.** *Eight jobs were already held by
   real members whose issuer can never tick when this was written. A guard on
   the way OUT would seal them in, so `returnJob` is deliberately unguarded and
   this asserts it.*

     npm run ghost                                                            */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { BRICKS } = await import("../src/lib/seed.ts");
const { readiness } = await import("../src/lib/blocks.ts");
const B = budget({ seconds: 420, label: "ghost", every: 20 });
const findings = [];
const browser = await chromium.launch();
const settleOn = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1600);
};

/* ⛔ A REAL MEMBER, THROUGH THE FRONT DOOR. *`signIn` is a journey since round
   25 — it fills the funnel, takes the one-time code and proves the address —
   and a gate that signed in as a character would be asserting facts about
   scenery.* */
const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();
let cap = null, pressed = null;
p.on("request", (r) => { const h = r.headers(); if (r.method() === "POST" && h["next-action"]) cap = { url: r.url(), headers: h, body: r.postData() }; });

/* ─── ① LEARN THE ACT'S ADDRESS FROM A TAKE THAT IS ALLOWED ──────────────── */
B.spend("a take that is allowed");
/* ⛔ AND IT NEVER OPENS THE STORE. *Driven: this gate's first version queried
   the credentials table directly and PGlite aborted — the dev server holds that
   folder and it is single-writer, so the query came back empty and the gate
   reported COULD NOT MEASURE about a record that was fine.* **The fixture IS
   the invented population: its 65 members never went through the door, so not
   one of them has a credentials row.** *Every job the fixture holds is a job
   nobody can answer for, and that is a fact about the file rather than a
   reading of the store.*
   ⚑ *Capturing the act's address needs only that a POST was made, which a
   refused take makes too — so this presses whatever offers the control.* */
/* ⛔ AND NOT ONE THAT IS ALSO WAITING ON ANOTHER JOB. *Driven: `RS-0108` is
   issued by an account nobody can answer for AND waits on `PR-0409`, so it met
   round 36's dependency refusal first — both sentences are true and the gate
   was asserting on an ambiguous subject.* **A gate that cannot tell which of
   two guards refused is measuring neither.** */
const open = BRICKS.filter((b) => b.state === "open" && !b.holder && readiness(b).state !== "waiting");
for (const b of open.slice(0, 14)) {
  await p.goto(`${BASE}/brick/${b.code}#act`, { waitUntil: "domcontentloaded" });
  await settleOn(p);
  const act = p.locator("main button").filter({ hasText: /^Take it$/ }).last();
  if (!(await act.count())) continue;
  await act.scrollIntoViewIfNeeded(); await act.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(1200);
  const yes = p.locator("main button").filter({ hasText: /^(Yes, do it|Take it|Do it|Confirm)$/ }).last();
  if (await yes.count()) await yes.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(3000);
  if (cap) { pressed = b.code; break; }
}
if (!cap) {
  console.log("\n  ⛔ COULD NOT MEASURE — no open job offered a take, so there is no act to re-issue.\n");
  await browser.close(); process.exit(2);
}
const call = async (code) => {
  const res = await p.request.post(cap.url, {
    headers: { "next-action": cap.headers["next-action"], "content-type": cap.headers["content-type"] ?? "text/plain;charset=UTF-8", accept: "text/x-component" },
    data: (cap.body ?? "").split(pressed).join(code),
  });
  return await res.text();
};
const took = (t) => /Taken — the clock is running/.test(t);

/* ─── ② ⛔ THE GHOST'S JOB, BY THE DOOR THE PAGE DOES NOT DRAW ────────────── */
B.spend("a job issued by an account that can never sign in");
/* ⛔ AND THE SUBJECT IS OPEN IN THE STORE, NOT MERELY IN THE FIXTURE. *Driven,
   and it is the fault that would have shipped: the first subject was already
   HELD from an earlier drive, so removing the counterparty clause altogether
   left the take refused by `state = 'open'` — the gate stayed green on an
   injured product, which is the one thing a gate may not do.* **The fixture
   says which jobs nobody can answer for; only the page says which are still
   open.** */
let refusedIt = null, named = null, GH = null;
for (const b of open) {
  if (b.code === pressed) continue;
  B.spend(`looking for a job nobody can answer for that is still open`);
  await p.goto(`${BASE}/brick/${b.code}`, { waitUntil: "domcontentloaded" });
  await settleOn(p);
  const txt = await p.locator("main").innerText().catch(() => "");
  if ((txt.match(/\b(Open|Held|In hand|Delivered|Verified|Settled|Returned|Expired)\b/) ?? [])[1] === "Open") { GH = b.code; break; }
  if (B.spent > 240) break;
}
if (!GH) { console.log("\n  ⛔ COULD NOT MEASURE — every job the fixture holds is already taken. `npm run db:seed` restores their states.\n"); await browser.close(); process.exit(2); }
{
  const t = await call(GH);
  /* ⛔ AND SILENCE IS NOT A REFUSAL. *Driven: the act's own statement threw —
     it joined `members` for `m.handle`, a column that does not exist — so the
     response carried no pill at all and this gate scored it as a pass on its
     first clause.* **An act that says nothing has not refused anything.** */
  const spoke = /Taken — the clock is running|Nobody can answer|It is not open|Not yet/.test(t);
  if (!spoke) findings.push(`⛔ the act returned no sentence for ${GH} — it did not refuse, it fell over, and a gate reading that as a refusal is reading silence`);
  refusedIt = spoke && !took(t);
  named = /Nobody can answer for that account/.test(t);
  if (process.argv.includes("--say")) console.log("   PAYLOAD:", (t.match(/"says":"[^"]*"/) ?? t.match(/Nobody[^"]*|It is not open[^"]*|Not yet[^"]*/) ?? ["(none)"])[0].slice(0, 200));
  if (!refusedIt) findings.push(`⛔ ${GH} was TAKEN — its issuer has no credentials row and can never tick, so that job can never close`);
  else if (!named) findings.push(`⛔ ${GH} was refused with the wrong sentence — a member cannot guess that the other side does not exist`);
}

/* ─── ③ ⛑ AND THE WAY OUT IS STILL OPEN, WHICH IS A CLAIM ABOUT THE SOURCE ──
   *Eight jobs were held by real members with unanswerable issuers when this was
   written. There is no browser path to them — the holder is somebody else — so
   this asserts the thing that would strand them: that `returnJob` carries no
   such clause.* **A gate asserting a source fact says so rather than dressing
   it up as a drive.** */
B.spend("the exit is not guarded");
const { readFileSync } = await import("node:fs");
const exitOpen = !/isReal\(/.test(readFileSync("src/server/acts/returnJob.ts", "utf8"));
if (!exitOpen) findings.push("⛔ `returnJob` carries the counterparty clause — that seals in every member already holding work an unanswerable account issued");

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  GHOST — @${creds.handle} joined at the door, and pressed past the screen\n`);
/* ⛔ AND THIS LINE SAID "a job somebody can answer for" AND WAS WRONG. *Every
   job the fixture holds is one nobody can answer for — that is the whole point
   of the row — so the press that teaches the gate the act's address is itself a
   refused press. It only ever needed the REQUEST, not the outcome.* */
console.log(`    ·  learned the act's address by pressing ${pressed} — the request is what it needs, not the answer`);
console.log(`    ${t(refusedIt)}  ⛔ ${GH ?? "—"} is issued by an account that can never tick, and the ACT refuses it`);
console.log(`    ${t(named)}  ⛔ and the refusal says so, in a sentence a member could not have guessed`);
console.log(`    ${t(exitOpen)}  ⛑ and the way out is not guarded — returnJob carries no such clause\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  Nothing a member presses binds them to an account nobody can answer for.\n");
process.exit(0);
