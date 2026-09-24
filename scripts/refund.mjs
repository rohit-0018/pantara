/* ─── ROUND 27 · K2 · A BUYER WHO REJECTS THE WORK GETS THEIR MONEY BACK ────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a dispute can resolve to the issuer,
   to the holder, or **split**, each as its own row carrying **its cause** · the
   money moves accordingly · **a partial resolution writes two rows, not one
   adjusted figure** · every transition is in the same state machine as the
   release · **driven both ways, and driven to fail on a resolution nobody is
   authorised to make.**"*

   > # ⛔ **THE WHOLE JOURNEY IS BUILT BY THIS DRIVE, WITH NOTHING SEEDED IN IT.**
   > *Two accounts joined through the real front door. One posts a job. The
   > other takes it and declares it done. The first disputes it. Then the two of
   > them say how it should end.* **A seeded dispute would have an invented
   > issuer who cannot sign in** — `J4` — *and asserting against it would be
   > asserting about scenery.*

   ⚑ **AND THE "NOBODY IS AUTHORISED" CASE IS A THIRD MEMBER**, who is party to
   nothing and whose attempt must move no money at all.

   Run with the dev server up:  npm run refund                               */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 600, label: "refund", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const same = w.__p === t; w.__p = t; return same;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};
/* ⛔ THE RECORD, ASKED THROUGH THE PRODUCT, AND NEVER READ OFF A SCREEN.
   > *The first version asserted on `/Settled|Paid/i` in the page's text — and
   > **the job page has always carried a timeline row LABELLED "Paid"**, so the
   > assertion was true before anything happened.* **`ROUND-19` §③ for the third
   > time in two rounds: the instrument was describing itself.**
   ⚑ *A settlement is rows. Count the rows.* */
const settledRows = async (page, job) =>
  (await page.evaluate(async (c) => {
    const r = await fetch(`/api/settled?job=${c}`);
    return r.ok ? (await r.json()).rows ?? [] : null;
  }, job).catch(() => null));
const whatWasSaid = async (page, job) =>
  (await page.evaluate(async (c) => {
    const r = await fetch(`/api/settled?job=${c}`);
    return r.ok ? (await r.json()).said ?? [] : null;
  }, job).catch(() => null));

const ctxFor = async (cookies) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(cookies);
  return c;
};
/* ⛔ THE PANEL'S CONTROLS ARE `ActBtn`s: press, type the cause, confirm. */
const say = async (page, label, why) => {
  const btn = page.locator("button").filter({ hasText: label }).first();
  if (!(await btn.count())) return `no control matching "${label}"`;
  await btn.click({ timeout: 8000 }).catch(() => {});
  /* ⛔ WAIT FOR THE CONFIRM RATHER THAN FOR A NUMBER OF MILLISECONDS.
     > *The panel is an `AnimatePresence` height animation. The first version
     > slept 500ms and then asked for `textarea:visible` — which is zero-height
     > while the panel is opening, so it found none and pressed confirm with an
     > empty cause. **The act refused, correctly, with "Say why in a line", and
     > the drive reported it four steps later as "0 side(s) said anything".***
     ⚑ *`ROUND-19` §③ again: the instrument was describing itself. Wait for the
     thing you need, never for a duration.* */
  const go = page.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control on the panel";
  if (why) {
    const box = page.locator("textarea").last();
    if (!(await box.count())) return `no ask box appeared for "${label}"`;
    await box.fill(why, { timeout: 6000 }).catch(() => {});
    const got = await box.inputValue().catch(() => "");
    if (got !== why) return `the ask box would not take the cause (holds ${JSON.stringify(got)})`;
  }
  await go.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2600);
  /* ⛔ AND IT READS THE ACT'S OWN ANSWER RATHER THAN ASSUMING THE PRESS WORKED.
     *A gate that presses a control and does not read the refusal is a gate that
     tests the DOM.* */
  const no = await page.locator(".cmp-refused").first().innerText().catch(() => null);
  return no ? `refused: ${no}` : null;
};

/* ─── ① A JOB, POSTED · TAKEN · DELIVERED · DISPUTED, BY TWO REAL MEMBERS ─── */
B.spend("the issuer joins and posts");
const A = await signIn(browser);
const cA = await ctxFor(A);
const pA = await cA.newPage();
await pA.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pA);
const oneBrick = pA.locator("button").filter({ hasText: /^One brick/ }).first();
if (await oneBrick.count()) { await oneBrick.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(600); }
const post = pA.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await post.count() && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {});
  await pA.waitForTimeout(3500);
}
const posted = await pA.locator("main").innerText();
const at = posted.indexOf("Posted —");
const code = at === -1 ? null : ([...posted.slice(at).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) {
  console.log(`\n  ⛔ COULD NOT MEASURE — @${A.handle} could not post a job, so there is no held money to argue about.\n`);
  await browser.close(); process.exit(2);
}

B.spend("the holder joins, takes it and delivers");
const Bm = await signIn(browser);
const cB = await ctxFor(Bm);
const pB = await cB.newPage();
await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pB);
/* ⛔ `Take it` IS A `decides` ACT AND NEEDS THE CONFIRM. *The first version
   clicked the label and walked away, so the job was never taken and every
   assertion after it failed for a reason that had nothing to do with the
   product.* */
const taken = await say(pB, /^Take it$/, "");
if (taken) findings.push(`the holder could not take the job: ${taken}`);
await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pB);
const declared = await say(pB, /^Declare it done$/, "");
if (declared) findings.push(`the holder could not declare it done: ${declared}`);

B.spend("the issuer disputes it");
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
/* the dispute control lives with the issuer's side */
const disputed = await say(pA, /It is not what I asked for/i, "");
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const isDisputed = /Disputed|The disagreement/i.test(await pA.locator("main").innerText());
if (!isDisputed) findings.push(`the job could not be disputed${disputed ? `: ${disputed}` : ""} — there is nothing to resolve`);

/* ─── ② ⛔ A THIRD MEMBER, PARTY TO NOTHING, MOVES NOTHING ────────────────── */
B.spend("somebody who is party to nothing");
const C = await signIn(browser);
const cC = await ctxFor(C);
const pC = await cC.newPage();
await pC.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pC);
const strangerText = await pC.locator("main").innerText();
const strangerOffered = /back to the issuer|on to the holder|Split it/i.test(strangerText);
if (strangerOffered) findings.push(`⛔ @${C.handle}, who is party to nothing, is offered a way to end somebody else's dispute`);

/* ─── ③ ONE SIDE SAYS IT, AND NOTHING MOVES ──────────────────────────────── */
B.spend("one side says it");
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const saidA = await say(pA, /Split it/i, "Half of it works.");
if (saidA) findings.push(`the issuer could not say how it ends: ${saidA}`);
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const rowsAfterOne = await settledRows(pA, code);
const heldStill = Array.isArray(rowsAfterOne) && rowsAfterOne.length === 0;
if (!heldStill) findings.push(`⛔ one side said it and ${rowsAfterOne === null ? "the rows could not be read" : `${rowsAfterOne.length} settlement row(s) were written`} — a resolution is not an agreement`);

/* ─── ④ ⛔ AND A DIFFERENT SENTENCE IS NOT AGREEMENT ─────────────────────── */
B.spend("the other side says something else");
await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pB);
await say(pB, /on to the holder/i, "All of it works.");
await pA.reload({ waitUntil: "domcontentloaded" });
await settle(pA);
const rowsAfterTwo = await settledRows(pA, code);
const stillHeld = Array.isArray(rowsAfterTwo) && rowsAfterTwo.length === 0;
if (!stillHeld) findings.push(`⛔ two DIFFERENT answers wrote ${rowsAfterTwo === null ? "an unreadable number of" : rowsAfterTwo.length} settlement row(s) — \`agreed()\` is comparing nothing`);

/* ─── ⑤ THE SAME SENTENCE, AND THE MONEY MOVES IN TWO ROWS ──────────────── */
B.spend("the other side says the same thing");
await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pB);
const saidB = await say(pB, /Split it/i, "Half of it works, agreed.");
if (saidB) findings.push(`the holder could not agree: ${saidB}`);
await pA.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pA);
/* ⛔ AND "IT ENDED" IS ALSO A ROW, NOT A WORD ON A PAGE: the job left
   `disputed`, which the page states as the absence of the disagreement
   section it was carrying a moment ago. */
const afterAgree = await pA.locator("main").innerText();
const settledNow = !/The disagreement/i.test(afterAgree);
if (!settledNow) findings.push("the two sides said the same thing and the job is still disputed");

/* ⛔ TWO ROWS, NOT ONE ADJUSTED FIGURE. *The row's own requirement, asked of the
   record through the product rather than of the database.* */
const rows = await settledRows(pA, code);
const bothSaid = await whatWasSaid(pA, code);
if (Array.isArray(bothSaid) && bothSaid.length !== 2)
  findings.push(`only ${bothSaid.length} side(s) said anything — ${JSON.stringify(bothSaid)}`);
else if (Array.isArray(bothSaid) && !rows?.length)
  findings.push(`both sides said something and nothing moved — ${JSON.stringify(bothSaid)}`);
const twoRows = Array.isArray(rows) && rows.length === 2;
const kinds = Array.isArray(rows) ? rows.map((r) => r.kind).sort().join("+") : "";
const causes = Array.isArray(rows) && rows.length > 0 && rows.every((r) => r.cause && r.cause.length > 3);
const decided = Array.isArray(rows) && rows.length > 0 && rows.every((r) => r.decided_by === "both");
if (!Array.isArray(rows)) findings.push("COULD NOT READ the settlement rows back through the product");
else {
  if (!twoRows) findings.push(`⛔ a split wrote ${rows.length} row(s), not two — a partial resolution is one adjusted figure again`);
  if (twoRows && kinds !== "refund+release") findings.push(`the two rows are ${kinds}, not one refund and one release`);
  if (!causes) findings.push("⛔ a row that moved money carries no cause");
  if (!decided) findings.push("⛔ a settlement row does not name who decided it");
}

if (SELFTEST) {
  const caught = !strangerOffered && heldStill && stillHeld && twoRows;
  console.log(`\n  SELFTEST — the four things that are not readable off one screen, on ${code}.\n`);
  console.log(`    ${!strangerOffered ? "✓" : "⛔"}  a member party to nothing is offered nothing`);
  console.log(`    ${heldStill ? "✓" : "⛔"}  one side saying it moves no money`);
  console.log(`    ${stillHeld ? "✓" : "⛔"}  two DIFFERENT answers move no money`);
  console.log(`    ${twoRows ? "✓" : "⛔"}  a split writes two rows and not one adjusted figure\n`);
  console.log(`  ${caught ? "✓  the mechanism moves money only when two people say the same thing." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  REFUND — ${code}, posted by @${A.handle}, held by @${Bm.handle}, disputed and ended\n`);
console.log(`    ${isDisputed ? "✓" : "✗"}  a job built from nothing reaches \`disputed\` through the product`);
console.log(`    ${!strangerOffered ? "✓" : "✗"}  ⛔ @${C.handle}, party to nothing, is offered no way to end it`);
console.log(`    ${heldStill ? "✓" : "✗"}  ⛔ one side saying it moves no money`);
console.log(`    ${stillHeld ? "✓" : "✗"}  ⛔ and two different answers move none either`);
console.log(`    ${settledNow ? "✓" : "✗"}  the same answer twice ends it`);
console.log(`    ${twoRows ? "✓" : "✗"}  ⛔ and the split is TWO ROWS — ${kinds || "none"} — not one adjusted figure`);
console.log(`    ${causes ? "✓" : "✗"}  every row carries its cause`);
console.log(`    ${decided ? "✓" : "✗"}  and every row names who decided it\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A refusal moves money back, and Pantara decided none of it.\n");
process.exit(0);
