/* ─── ROUND 23 · G6 · THE STUDIO MOVES THE PROJECT ──────────────────────────

   ⛔ **THE ROW'S CHECKER, WORD FOR WORD: "Change a project through the Studio
   and assert the Gantt's own figures move with it, **asserted by a gate rather
   than by looking**. The project page and the Studio must print the same
   committed total — the rule `W6` already established."**

   > # ⛔ **THE DEFECT THIS GATE WAS WRITTEN AGAINST WAS NOT THE MISSING BUTTON.**
   > *Wiring `Acts` was an afternoon. Then the act landed, the state changed on
   > every surface that reads it — and **the chart did not move a pixel**,
   > because every figure on a Gantt row hangs off `claimedAt` and the overlay
   > wrote `state` and `holder` and nothing else.* **A write you cannot see is
   > the leak the template calls a leak**, and it was invisible precisely
   > because the page around the chart updated correctly.

   ⛔ **AND IT READS ATTRIBUTES, NEVER PROSE.** *`G3`'s gate asked the page
   whether it contained the word "verified", got a yes from a legend, and
   reported that one tick had closed a job when nothing had closed.* The chart
   carries `data-rows`, `data-closed`, and per row `data-job` / `data-started` /
   `data-ran`; the money carries `data-figure`. **A figure printed as "£1.2m"
   cannot be summed, and `W6`'s identity is an equation.**

   Run with the dev server up:  npm run studio                                */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, CANNOT_MEASURE } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { BLOCKS } = await import("../src/lib/seed.ts");
const { blockRoll, readiness } = await import("../src/lib/blocks.ts");
const { isLive } = await import("../src/lib/acts.ts");

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "studio", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(400);
};

/* ⛔ WHAT THE SURFACE SAYS, TAKEN OFF THE ELEMENTS THAT SAY IT. */
const readStudio = (p) => p.evaluate(() => {
  const num = (el) => (el ? Number(el.getAttribute("data-gbp") ?? el.getAttribute("data-figure")) : NaN);
  /* the hero band: the label is the key, because the four counts sit in an
     unkeyed flex row and reading them by position is how a layout change
     silently renames a figure */
  const band = {};
  for (const cell of document.querySelectorAll("div")) {
    const k = cell.firstElementChild?.textContent?.trim();
    if (!k || !["Ready now", "Waiting", "In hand", "Closed", "Worth"].includes(k)) continue;
    const f = cell.querySelector("[data-gbp], [data-figure]");
    if (f && band[k] === undefined) band[k] = num(f);
  }
  const money = [...document.querySelectorAll(".st-fig")].map((a) => ({
    k: a.querySelector("span")?.textContent?.trim() ?? "",
    v: num(a.querySelector("[data-gbp]")),
  }));
  const gt = document.querySelector(".gt");
  const rows = [...document.querySelectorAll(".gt-row")].map((r) => ({
    code: r.getAttribute("data-job"),
    started: r.hasAttribute("data-started"),
    ran: Number(r.getAttribute("data-ran")),
  }));
  return {
    band,
    money,
    gantt: gt ? { rows: Number(gt.getAttribute("data-rows")), closed: Number(gt.getAttribute("data-closed")) } : null,
    rows,
    holders: [...document.querySelectorAll(".st-person .st-who")]
      .map((a) => (a.getAttribute("href") ?? "").replace(/\?.*$/, "").split("/record/")[1] ?? null)
      .filter(Boolean),
    acts: [...document.querySelectorAll("button")].map((b) => b.textContent.trim()),
  };
});

/* ─── THE SUBJECT: A PROJECT WITH AN OPEN JOB, AND A MEMBER FREE TO TAKE IT ──

   ⛔ **THE FIXTURE PROPOSES AND THE SERVED PAGE DISPOSES.** *`BRICKS` is the
   generated record with no database in front of it, so a job it calls open may
   have been taken by a member — or by a previous run of this gate — an hour
   ago.* **Round seventeen's rule: drive the thing before you believe the
   record that says it is waiting.** */
/* ⛔ ROUND 25 · J3 · THE TAKER IS WHOEVER THE DOOR MADE, NOT A NAME FROM THE
   FIXTURE. *`signIn` joins a fresh account now — invented members have no
   credential and cannot be signed in as — and a fresh account is a stranger to
   every project, which is exactly what this drive needed the `takers` list to
   guarantee.* **The list is gone and the guarantee is stronger.** */
B.spend("find a project this drive can actually move");
const candidates = [];
for (const bl of BLOCKS) {
  const roll = blockRoll(bl.id);
  if (!roll || roll.bricks.length < 2) continue;
  const live = roll.bricks.filter(isLive);
  /* ⛔ THE GANTT MUST HAVE SOMETHING LEFT TO DRAW. A project whose every job
     has closed renders a sentence where the chart goes, and a gate asserting
     a chart moved against a project that has no chart is measuring nothing. */
  if (!live.length) continue;
  /* ⛔ ROUND 36 · N4 · AND NOTHING IT WAITS ON IS STILL RUNNING. *Until this
     round a job whose blocker was open could be taken, and this gate took one —
     `PR-0381`, which waits on `DS-0227`. The act refuses it now, correctly, and
     the gate went red reporting that the CHART had not moved.* **A gate that
     fails because the product got stricter is not the same as a gate that
     fails: the subject was wrong, not the product.** ⚑ *`readiness` is the same
     function the act's fifth clause is written from and the same one eleven
     surfaces draw — one definition, three readers.* */
  const open = live.filter((b) => b.state === "open" && !b.holder && b.visibility === "public"
    && readiness(b).state !== "waiting");
  if (!open.length) continue;
  candidates.push({ block: bl, code: open[0].code });
}

const ctx = { close: async () => {} };
let block = null, taker = null, code = null, page = null, before = null, home = null;
for (const c of candidates) {
  const cx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const cookies = await signIn(browser);
  await cx.addCookies(cookies);
  const p = await cx.newPage();
  await p.goto(`${BASE}/block/${c.block.id}`, { waitUntil: "domcontentloaded" });
  await settle(p);
  const snap = await readStudio(p);
  const offered = snap.acts.some((a) => /^Take (the one job that is open|one of the \d+ that are open)$/.test(a));
  const drawn = (snap.rows ?? []).some((r) => r.code === c.code && !r.started);
  if (offered && drawn) {
    block = c.block; taker = cookies.handle; code = c.code; page = p; before = snap; home = `${BASE}/block/${c.block.id}`;
    break;
  }
  await cx.close();
}
if (!block) {
  console.log(`\n  ⛔ COULD NOT MEASURE — none of ${candidates.length} project(s) offers a take to a member who is a stranger to it.\n`);
  await browser.close(); process.exit(CANNOT_MEASURE);
}
void ctx; void home;

/* ─── ① ⛔ W6 · ONE PROJECT, ONE MODEL OF ITS MONEY ──────────────────────── */
const sumOf = (r) => r.money.reduce((s, x) => s + (Number.isFinite(x.v) ? x.v : NaN), 0);
const committedBefore = before.band.Worth;
const studioBefore = sumOf(before);
if (!Number.isFinite(committedBefore) || !Number.isFinite(studioBefore)) {
  findings.push(`${block.id} does not print a machine-readable committed total — page ${committedBefore}, studio ${studioBefore}`);
} else if (committedBefore !== studioBefore) {
  findings.push(`⛔ W6 BROKEN — the page prints £${committedBefore} committed and the Studio's three figures sum to £${studioBefore}. Two models of one project's money.`);
}

/* ─── ② THE ACT, PRESSED ON THE STUDIO ITSELF ───────────────────────────── */
B.spend(`${taker} takes a job through the Studio`);
const btn = page.locator("button").filter({ hasText: /^Take (the one job that is open|one of the \d+ that are open)$/ }).first();
if (!(await btn.count())) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${taker} is offered no take on ${block.id}; the acts were: ${before.acts.join(" · ") || "none"}\n`);
  await browser.close(); process.exit(CANNOT_MEASURE);
}
/* ⛔ THE SELFTEST DOES NOT PRESS IT. *A gate whose green survives the act never
   happening is a green about the page and not about the act* — and this one's
   whole claim is that the chart follows the write. */
if (!SELFTEST) {
  await btn.click({ timeout: 8000 });
  const yes = page.locator("button").filter({ hasText: /^Yes, do it$/ }).first();
  await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
  if (await yes.count()) await yes.click({ timeout: 8000 });
  await page.locator("span").filter({ hasText: /^Done —/ }).first()
    .waitFor({ state: "visible", timeout: 10000 }).catch(() => {});
}
await page.reload({ waitUntil: "domcontentloaded" });
await settle(page);
const after = await readStudio(page);

/* ─── ③ THE GANTT'S OWN FIGURES MOVED ───────────────────────────────────── */
const rowBefore = before.rows.find((r) => r.code === code) ?? null;
const rowAfter = after.rows.find((r) => r.code === code) ?? null;
const drewIt = !!rowAfter && rowAfter.started && !(rowBefore?.started);
if (!rowAfter) findings.push(`${code} has no row on the chart after it was taken`);
else if (!drewIt) findings.push(`⛔ THE CHART DID NOT MOVE — ${code} was taken and its row still has no bar. Every figure on a row hangs off claimedAt, and nothing wrote one.`);
if (rowAfter && rowAfter.ran < 0) findings.push(`⛔ ${code} has run ${rowAfter.ran} days — the moment was written from the wall clock, not the product's present`);

/* ─── ④ AND THE PAGE AROUND IT AGREES ───────────────────────────────────── */
/* ⛔ IT LEAVES "READY NOW" *OR* "WAITING", AND THE GATE MAY NOT PICK ONE.
   *The first version of this assertion demanded ready fall by one and went red
   on a green product* — round twenty's rule, from the inside: when a driven
   figure disagrees with a written one, suspect the definition before the
   document.
   ⛑ **AND THE REASON PRINTED HERE IS RETRACTED, WHICH ROUND 17 SAYS TO GO AND
   DO RATHER THAN LEAVE.** *It read: "`PR-0381` was open and takeable and sat
   under WAITING, because nothing in `takeJob` refuses a job whose blocker is
   still running." **Round 36 `N4` made that refusal, so a waiting job is no
   longer takeable and `PR-0381` is no longer this gate's subject.*** The
   assertion stays as it is: the two bands are still summed, because which of
   them a job leaves is not this gate's business. */
const waitingBefore = before.band["Ready now"] + before.band.Waiting;
const waitingAfter = after.band["Ready now"] + after.band.Waiting;
const moved = after.band["In hand"] === before.band["In hand"] + 1 && waitingAfter === waitingBefore - 1;
if (!moved) findings.push(`the band did not move — untaken ${waitingBefore}→${waitingAfter}, in hand ${before.band["In hand"]}→${after.band["In hand"]}`);
const onIt = after.holders.includes(taker);
if (!onIt) findings.push(`@${taker} took ${code} and does not appear under Who is on it`);

/* ─── ⑤ AND THE MONEY STILL HAS ONE MODEL ───────────────────────────────── */
const committedAfter = after.band.Worth;
const studioAfter = sumOf(after);
if (committedAfter !== studioAfter) {
  findings.push(`⛔ W6 BROKEN AFTER THE ACT — page £${committedAfter}, studio £${studioAfter}`);
}
if (committedAfter !== committedBefore) {
  findings.push(`taking a job changed what the project is worth: £${committedBefore} → £${committedAfter}`);
}

/* ─── ⑥ AND IT GIVES THE JOB BACK ──────────────────────────────────────────
   > # ⛔ **THIS GATE HAD BEEN EATING THE RECORD, AND THE WALK FOUND IT: "none of 18 projects offers a take to a member who is a stranger to it."**
   > *Every run took a job and never gave it back, so the open jobs ran out —
   > and the picker read the FIXTURE, which still called them open.*
   ✅ **So it hands it back through the product's own control**, which makes the
   gate idempotent and drives a fifth act while it is there. *A gate that
   changes the record every time it runs is a gate with a shelf life.* */
if (!SELFTEST) {
  B.spend("hand it back");
  const back = page.locator("button").filter({ hasText: /^Hand back / }).first();
  if (await back.count()) {
    await back.click({ timeout: 8000 }).catch(() => {});
    const yes = page.locator("button").filter({ hasText: /^Yes, do it$/ }).first();
    await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    if (await yes.count()) await yes.click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1200);
  } else findings.push("the Studio offers no way to hand back a job it just took");
}

await browser.close();

if (SELFTEST) {
  console.log(`\n  SELFTEST — ${taker} opened ${block.id} and the act was NOT pressed.`);
  console.log(`  The gate must report the chart standing still.\n`);
  const caught = findings.some((f) => /THE CHART DID NOT MOVE/.test(f));
  console.log(`  ${caught ? "✓  it did: " + findings.find((f) => /THE CHART DID NOT MOVE/.test(f)) : "⛔  IT PASSED WITH NOTHING PRESSED — its green is about the page, not the act."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  STUDIO — ${block.id}, ${before.gantt?.rows ?? 0} jobs on the chart, moved by @${taker}\n`);
console.log(`    ${committedBefore === studioBefore ? "✓" : "✗"}  ⛔ W6 — the page prints £${committedBefore} committed and the Studio's three figures sum to the same`);
console.log(`    ${drewIt ? "✓" : "✗"}  ${code} was taken FROM THE STUDIO and the chart drew its bar`);
console.log(`    ${moved ? "✓" : "✗"}  untaken ${waitingBefore}→${waitingAfter} · in hand ${before.band["In hand"]}→${after.band["In hand"]}`);
console.log(`    ${onIt ? "✓" : "✗"}  @${taker} is under Who is on it, holding it\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The Studio changes the project, and the Gantt redraws from what changed.\n");
process.exit(0);
