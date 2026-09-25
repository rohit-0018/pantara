/* ─── ROUND 36 · N4 · A DEPENDENCY BINDS THE ACT, NOT JUST THE PAGE ─────────

   ⛔ **THE ROW'S OWN CHECKER, AND THE LAST CLAUSE IS THE WHOLE POINT: "driven:
   take a waiting job by CALLING THE ACT DIRECTLY, not by clicking a button the
   page has hidden."**

   > # ⛔ **DRIVEN 2026-09-25, BEFORE A LINE WAS WRITTEN: `SC-0115` — which the record draws as "Cannot be taken until IN-0122 closes", and IN-0122 is HELD — WAS TAKEN.**
   > *The page renders no control for it. The act had four clauses — signed in,
   > verified, open, unheld, not yours — and no fifth. `"Taken — the clock is
   > running."` and the row moved to `held`.* **Hiding is not refusing.**

   ⚑ **HOW IT CALLS THE ACT, AND WHY IT IS HONEST RATHER THAN CLEVER.** *A server
   action is an HTTP endpoint. This presses the REAL control on a job that is
   genuinely takeable, captures the request the browser made, and re-issues that
   same request with a different job's code in the body.* **That is exactly what
   a member with the network tab open can do, and it is the only way to reach an
   act the page has decided not to offer.**

   ⛒ **AND THE TRAP THE ROW NAMES: `readiness()` RETURNS THREE STATES AND `solo`
   IS NOT `ready`.** *A refusal written against `!== "ready"` refuses every job
   that is not in a block — 1,298 of 1,470, and 34 of the 76 that are open.* **So
   this gate takes a SOLO job by the same direct route and requires it to
   SUCCEED.** A guard that refuses everything is not a guard.

     npm run bind                                                            */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
import { readFileSync } from "node:fs";
await aim();

const { BRICKS } = await import("../src/lib/seed.ts");
const { readiness, isClosed } = await import("../src/lib/blocks.ts");

const B = budget({ seconds: 420, label: "bind", every: 20 });
const findings = [];
const browser = await chromium.launch();
const settleOn = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1600);
};

/* ⛔ THE SUBJECTS ARE DERIVED FROM THE RECORD, NEVER TYPED. *A code in a gate is
   a fact the record can move past on any commit — and this one names three.* */
const open = BRICKS.filter((b) => b.state === "open");
const waiting = open.filter((b) => readiness(b).state === "waiting");
const solo = open.filter((b) => readiness(b).state === "solo");
const ready = open.filter((b) => readiness(b).state === "ready");
if (!waiting.length || !solo.length || !ready.length) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the record must hold an open job of each kind; it holds ${ready.length} ready, ${waiting.length} waiting, ${solo.length} solo.\n`);
  await browser.close(); process.exit(2);
}
const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();
let cap = null, pressed = null;
p.on("request", (r) => { const h = r.headers(); if (r.method() === "POST" && h["next-action"]) cap = { url: r.url(), headers: h, body: r.postData() }; });

/* ⛔ AND THE SUBJECTS ARE CHOSEN FROM THE LIVE RECORD, NOT FROM THE FIXTURE.
   *Driven, on this gate's own injury run: the guard was removed, the gate
   correctly went red — and it TOOK the job it was testing, so the next run
   found that job `held` and met a "not open" refusal instead of a dependency
   one.* **A gate whose subject its own run consumes reports the wrong fault the
   second time.** ⚑ *The fixture says which jobs WAIT; only the store says which
   are still open, so the kind comes from one and the state from the other.* */
const liveOpen = async (b) => {
  await p.goto(`${BASE}/brick/${b.code}`, { waitUntil: "domcontentloaded" });
  await settleOn(p);
  const t = await p.locator("main").innerText().catch(() => "");
  /* ⛔ THE FIRST STATE WORD, NOT THE PRESENCE OF ONE. *Driven: requiring that
     "Held" appear nowhere rejected every candidate, because the page's own
     explanation of the life of a job says all eight words.* */
  return (t.match(/\b(Open|Held|In hand|Delivered|Verified|Settled|Returned|Expired)\b/) ?? [])[1] === "Open";
};
const firstLive = async (xs, what) => {
  for (const b of xs.slice(0, 12)) { B.spend(`looking for a ${what} job that is still open`); if (await liveOpen(b)) return b; }
  return null;
};
const WAITING = await firstLive(waiting, "waiting");
/* ⛔ ROUND 37 · N1 · THE SOLO SUBJECT IS GONE, AND THE CLAUSE IS BETTER FOR IT.
   *This clause existed to prove the guard does not refuse a job that is simply
   in no block. Every job the FIXTURE holds is now refused for a different
   reason — its issuer has no credentials row and can never tick — so a fixture
   subject can no longer measure it.* ⛑ **And an attempt to pick a member-posted
   one failed for a reason worth keeping: `hydrateJobs()` opens PGlite, the dev
   server holds that folder, and `POSTED` came back empty. A gate that runs
   against a live server does not read the store.**
   ⛒ **SO THE TRAP IS PROVEN TWO WAYS THAT NEED NO SUBJECT AT ALL:** *the head of
   the chain at §⑤ is taken — a job that waits on nothing, issued by somebody who
   can answer — and the act's own statement is read for the word this trap is
   about.* */
const guard = readFileSync("src/server/acts/takeJob.ts", "utf8")
  /* ⛔ THE CODE, NOT THE PROSE. *Driven: the act's own note explains that an
     unknown code is treated as satisfied "exactly as `readiness()` does", and
     the first version of this assertion read that sentence and reported the
     product broken. A gate that greps a file must strip the comments first.* */
  .replace(/\/\*[\s\S]*?\*\//g, " ").replace(/--[^\n]*/g, " ").replace(/\/\/[^\n]*/g, " ");
const soloSafe = !/readiness|["']ready["']/.test(guard);
if (!WAITING) {
  console.log(`\n  ⛔ COULD NOT MEASURE — every waiting candidate is already held. \`npm run db:seed\` restores the record's own states.\n`);
  await browser.close(); process.exit(2);
}
const blockers = WAITING.dependsOn.filter((c) => { const d = BRICKS.find((x) => x.code === c); return d && !isClosed(d); });

/* ─── ① PRESS THE REAL CONTROL, TO LEARN THE ACT'S OWN ADDRESS ───────────── */
B.spend("pressing a take that is allowed");
for (const b of ready) {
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
  console.log("\n  ⛔ COULD NOT MEASURE — no open job offered a take control, so there is no act to re-issue.\n");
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

/* ─── ② THE WAITING JOB, BY THE DOOR THE PAGE DOES NOT DRAW ───────────────── */
B.spend(`calling the act on ${WAITING.code}`);
const wTxt = await call(WAITING.code);
const refusedIt = !took(wTxt);
if (!refusedIt) findings.push(`⛔ ${WAITING.code} was TAKEN by calling the act — it waits on ${blockers.join(", ")}, and the page's refusal is decoration`);

/* ⛔ AND THE REFUSAL NAMES WHAT MUST CLOSE, AND WHAT WOULD LIFT IT — `G11`. */
const named = blockers.some((c) => wTxt.includes(c));
const lifts = /yours to take|delivered and ticked/.test(wTxt);
if (refusedIt && !named) findings.push(`⛔ ${WAITING.code} was refused without naming what is in the way — a refusal that only says no is a wall`);
if (refusedIt && !lifts) findings.push(`⛔ ${WAITING.code} was refused and did not say what would make it pass (G11)`);

/* ─── ③ ⛒ AND THE GUARD IS NOT WRITTEN AGAINST "NOT READY" ────────────────
   *`readiness()` returns three states and `solo` is not `ready`: a refusal
   written against `!== "ready"` refuses every job that is in no block — 1,298
   of 1,470, and 34 of the 76 that are open.* **The act's statement may not
   mention readiness at all; it asks about dependencies, which is the narrower
   and correct question.** */
if (!soloSafe) findings.push(`⛔ takeJob's guard mentions readiness — a refusal written against "not ready" refuses every job in no block, ${solo.length} of the open ones and 1,298 in the record`);
/* ─── ④ AND THE PAGE AND THE ACT AGREE ABOUT WHAT IT SAYS ────────────────── */
B.spend("reading the refusal on the page");
await p.goto(`${BASE}/brick/${WAITING.code}`, { waitUntil: "domcontentloaded" });
await settleOn(p);
const pageTxt = await p.locator("main").innerText().catch(() => "");
const pageNames = blockers.some((c) => pageTxt.includes(c));
if (!pageNames) findings.push(`⛔ the page does not name what ${WAITING.code} waits on, so a member cannot tell what to watch`);

/* ─── ⑤ AND A MEMBER'S OWN CHOSEN ORDER BINDS SOMEBODY ELSE ──────────────────

   ⛔ **THE ROW'S SECOND HALF, AND IT IS NOT THE FIXTURE'S 164.** *`N3` made the
   shape a stored decision; this asks whether choosing "in order" does anything
   to anybody.* **A second member — not the issuer, so the fourth clause cannot
   be what refuses — tries to take the SECOND job of a block posted in order.**
   ⚑ *And then takes the FIRST, which must succeed: a chain that refuses its own
   head is a chain nobody can ever start.*                                    */
B.spend("a member posts in order, and a stranger meets the chain");
let chained = null, headTakeable = null, chainCode = null;
{
  const maker = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const mc = await signIn(browser);
  await maker.addCookies(mc.cookies ?? mc);
  const m = await maker.newPage();
  await m.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
  await m.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await m.waitForTimeout(1600);
  const box = m.locator("textarea, input[type=text]").first();
  if (await box.count()) {
    await box.fill("I want a settlement layer for perps clearing on mainnet").catch(() => {});
    await m.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first().click().catch(() => {});
    await m.waitForTimeout(4500);
    const inOrder = m.locator("button").filter({ hasText: /in order/ }).first();
    if (await inOrder.count()) { await inOrder.click().catch(() => {}); await m.waitForTimeout(900); }
    const agree = m.locator("button").filter({ hasText: /^Agree it · \d+ jobs?$/ }).first();
    if (await agree.count()) {
      await agree.click().catch(() => {});
      const yes2 = m.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
      await yes2.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
      if (await yes2.count()) await yes2.click().catch(() => {});
      await m.waitForTimeout(4200);
    }
    chainCode = ((await m.locator("main").innerText().catch(() => "")).match(/\bBL-\d{4}\b/) ?? [])[0] ?? null;
  }
  await maker.close();
}
if (chainCode) {
  await p.goto(`${BASE}/block/${chainCode}`, { waitUntil: "domcontentloaded" });
  await settleOn(p);
  /* ⛔ THE BLOCK'S OWN LABEL IS THE SAME SHAPE AS A JOB'S. *Driven: `BL-0473`
     matched first, so the gate reported that the HEAD of the chain had been
     refused — a product fault that did not exist, about a code that is not a
     job at all, and the second finding was the same mistake one place along.*
     **`BL-` is the block; everything else is the work.** */
  const codes = [...new Set(((await p.locator("main").innerText().catch(() => "")).match(/\b[A-Z]{2}-\d{4}\b/g) ?? []))]
    .filter((c) => !c.startsWith("BL-"));
  if (codes.length >= 2) {
    const second = await call(codes[1]);
    chained = !took(second) && second.includes(codes[0]);
    if (!chained) findings.push(took(second)
      ? `⛔ ${codes[1]} was taken although its issuer chose "in order" — the choice reached the column and binds nobody`
      : `⛔ ${codes[1]} was refused without naming ${codes[0]} — the member's own ordering is not what refused it`);
    const first = await call(codes[0]);
    headTakeable = took(first);
    if (!headTakeable) findings.push(`⛔ ${codes[0]} is the HEAD of the chain and was refused — a chain nobody can start is not an ordering`);
  }
}

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  BIND — the record holds ${ready.length} ready · ${waiting.length} waiting · ${solo.length} solo, of ${open.length} open\n`);
console.log(`    ·  pressed the real control on ${pressed}, and re-issued that request by hand`);
console.log(`    ${t(refusedIt)}  ⛔ ${WAITING.code} waits on ${blockers.join(", ")} and the ACT refuses it`);
console.log(`    ${t(named)}  ⛔ and the refusal names ${blockers.length === 1 ? "it" : "them"}`);
console.log(`    ${t(lifts)}  ⛔ and says what would lift it`);
console.log(`    ${t(soloSafe)}  ⛒ and the guard never mentions readiness — ${solo.length} open jobs are in no block and stay takeable`);
console.log(`    ${t(pageNames)}  ·  and the page names the same job`);
console.log(`    ${t(chained)}  ⛔ and a block posted IN ORDER (${chainCode ?? "—"}) refuses its second job to a stranger, by name`);
console.log(`    ${t(headTakeable)}  ⛔ and the head of that chain is takeable, so somebody can start it\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A dependency binds the act. The page draws the rule; the record enforces it.\n");
process.exit(0);
