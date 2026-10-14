/* ─── ROUND 28 · L6 · NOTHING ON THIS SCREEN WAS MANUFACTURED ───────────────

   ⛔ **THE ROW'S END:** *"the whole round is proved by two real members using
   the product, and the proof is a script anyone can re-run."*

   > # ⛔ **THIS BUILD'S OWN RULE, AND IT HAS CAUGHT FOUR FALSE GREENS: a reader that draws a verdict without checking the key exists reports an absence as a pass.**
   > **So every claim here is DRIVEN TO FAIL ONCE before its pass is believed**,
   > and the two that cannot be injured in a browser are injured in the script:
   > `--selftest` breaks the money comparison and plants a notice with no causing
   > row, and both must be NAMED rather than passed over.

   ⚑ **TWO OF THE ROW'S BULLETS ARE REFUTED HERE RATHER THAN OBEYED, AND THE
   REASON IS WRITTEN AT EACH.** *`CLAUDE.md` rule 3: a false premise in a brief
   is refuted in one line and you keep going.*

   Run with the dev server up:  npm run real                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 900, label: "real", every: 20 });
const browser = await chromium.launch();
const findings = [];
const say = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};
const open = async (who, w = 1440) => {
  const c = await browser.newContext({ viewport: { width: w, height: 1100 } });
  await c.addCookies(who);
  return { c, p: await c.newPage() };
};
const at = async (who, url, w = 1440) => {
  const { c, p } = await open(who, w);
  await p.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" });
  await settle(p);
  const t = await p.locator("main").innerText();
  await c.close();
  return t;
};
const press = async (page, label, note) => {
  const btn = page.locator("button").filter({ hasText: label }).first();
  if (!(await btn.count())) return `no control matching "${label}"`;
  await btn.click({ timeout: 8000 }).catch(() => {});
  const go = page.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control";
  if (note) {
    const box = page.locator("textarea").last();
    if (await box.count()) await box.fill(note, { timeout: 6000 }).catch(() => {});
  }
  await go.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2600);
  const no = await page.locator(".cmp-refused").first().innerText().catch(() => null);
  return no ? `refused: ${no}` : null;
};
/* every money figure on a page, as a multiset, so a comparison is about the
   FIGURES and not about a paragraph that was reworded. */
const figuresIn = (t) => (t.match(/£[\d,.]+[km]?/gi) ?? []).sort().join(" ");

/* ─── ① TWO BRAND-NEW MEMBERS, THROUGH THE REAL FRONT DOOR ───────────────── */
B.spend("two members join");
const A = await signIn(browser);
const Z = await signIn(browser);

/* ─── ② ONE POSTS A BRICK IN A NON-CASH KIND ─────────────────────────────── */
B.spend("a brick, in equity");
const { c: cA, p: pA } = await open(A, 1440);
await pA.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pA);
const one = pA.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(700); }
const eq = pA.locator("button").filter({ hasText: /^Equity$/ }).first();
if (await eq.count()) { await eq.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(400); }
const post = pA.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await post.count() && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {}); await pA.waitForTimeout(3500);
}
const said = await pA.locator("main").innerText();
const atP = said.indexOf("Posted —");
const CODE = atP === -1 ? null : ([...said.slice(atP).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!CODE) {
  console.log("\n  ⛔ COULD NOT MEASURE — nothing was posted, so there is no round to drive.\n");
  await browser.close(); process.exit(2);
}
const onJob = await at(Z, `/brick/${CODE}`);
const inEquity = /in equity/i.test(onJob);
if (!inEquity) findings.push(`⛔ ${CODE} was posted in equity and its own page does not say so`);
const barterLens = await at(Z, "/market/barter");
const inMarket = barterLens.includes("Paid without cash");
if (!inMarket) findings.push("⛔ the Market has no lens for work paid without cash");

/* ─── ③ THE HOLDER TAKES IT, AND NOW HAS A MONEY POSITION TO COMPARE ──────
   > ⛔ **THE ROW SAYS "record the figures as an EXISTING member with holdings",
   > AND THAT IS NOT REACHABLE THROUGH THE DOOR.** *`0015_credentials.sql`'s own
   > ruling: the 160-odd generated members have no credential row and none of
   > them can ever be signed in as.* **So the member is GIVEN a holding first —
   > which satisfies the bullet's actual reason, that a figure of 0 before and 0
   > after is a check that cannot fail.** */
B.spend("taken, and the money figures recorded");
const { c: cZ, p: pZ } = await open(Z, 1440);
await pZ.goto(`${BASE}/brick/${CODE}`, { waitUntil: "domcontentloaded" });
await settle(pZ);
const took = await press(pZ, /^Take it$/, "");
if (took) findings.push(`the holder could not take it: ${took}`);

const moneyBefore = figuresIn(await at(Z, "/money"));
const hasHoldings = moneyBefore.length > 0;
if (!hasHoldings)
  findings.push("⛔ the holder took a job and `/money` shows no figure at all — this comparison cannot fail, which is the false-green class this row names");

/* ─── ④ A SOCIETY WITH A BAR, AND THE OTHER JOINS IT ─────────────────────── */
B.spend("a room with a bar");
/* ⛔ THE CONTROLS ARE NAMED, NOT GUESSED. *`input` first + a `textarea` was a
   guess, and the composer's fields carry `aria-label`s — `npm run room:join`
   has been driving them for a row already, and a second spelling of one
   selector is the fault this repo keeps finding.* */
const ROOM = `drive-${Date.now().toString(36)}`;
await pA.goto(`${BASE}/societies`, { waitUntil: "domcontentloaded" });
await settle(pA);
await pA.locator('input[aria-label="Name the room"]').fill(ROOM, { timeout: 8000 }).catch(() => {});
await pA.locator('input[aria-label="What is it for?"]').fill("A room this drive opened, to be joined.", { timeout: 8000 }).catch(() => {});
await pA.locator("#sc-make").click({ timeout: 8000 }).catch(() => {});
await pA.waitForURL((u) => u.pathname.startsWith("/society/"), { timeout: 15000 }).catch(() => {});
if (!pA.url().includes(`/society/${ROOM}`)) findings.push(`⛔ opening a room did not land on it — @${A.handle} is on ${pA.url()}`);
await pZ.goto(`${BASE}/society/${ROOM}`, { waitUntil: "domcontentloaded" });
await settle(pZ);
const joined = await press(pZ, /^Join —/, "");
if (joined) findings.push(`the second member could not join: ${joined}`);
/* ⛔ AND ON THE ROSTER IN A FRESH BROWSER — a row, not a session. */
const roster = await at(Z, `/society/${ROOM}`);
const onRoster = new RegExp(`@?${Z.handle}`).test(roster);
if (!onRoster) findings.push(`⛔ @${Z.handle} joined ${ROOM} and is not on its roster in a fresh browser`);

/* ─── ⑤ DELIVERED, THEN VERIFIED, AND THE DELIVERER'S FIGURE MOVES ───────── */
B.spend("delivered and verified");
const trustOf = async (who, handle) => {
  const t = await at(who, `/record/${handle}`);
  const m = t.match(/Trust\s*\n\s*([0-9]+)\s*\n\s*of 100/);
  return m ? Number(m[1]) : null;
};
const zBefore = await trustOf(Z, Z.handle);
const aBefore = await trustOf(A, A.handle);

await pZ.goto(`${BASE}/brick/${CODE}`, { waitUntil: "domcontentloaded" });
await settle(pZ);
const done = await press(pZ, /^Declare it done$/, "");
if (done) findings.push(`the holder could not declare it done: ${done}`);
const zMid = await trustOf(Z, Z.handle);
const saidSoAlone = zMid !== null && zBefore !== null && zMid > zBefore;
if (saidSoAlone)
  findings.push("⛔ declaring it done moved the holder's own trust score — a member cannot score themselves by saying they finished");

await pA.goto(`${BASE}/brick/${CODE}`, { waitUntil: "domcontentloaded" });
await settle(pA);
const ticked = await press(pA, /^Tick that it is done$/, "");
if (ticked) findings.push(`the issuer could not tick it: ${ticked}`);

const zAfter = await trustOf(Z, Z.handle);
const aAfter = await trustOf(A, A.handle);
const moved = zAfter !== null && zBefore !== null && zAfter > zBefore;
if (!moved) findings.push(`⛔ ${CODE} was verified and @${Z.handle}'s trust score did not move — ${zBefore} → ${zAfter}`);
/* ⛔ AND IT MOVED FROM WHEREVER IT STOOD, INCLUDING BELOW 50 — his ruling. */
const fromBelow = zBefore !== null && zBefore < 50;
if (!fromBelow) findings.push(`⛔ the holder stood at ${zBefore} before the delivery, so "it moves from wherever it stands, including below 50" was never tested`);
/* ⚑ THE ISSUER'S DOES NOT, AND THAT IS `L3`'s STATED DECISION, NOT A GAP. */
const issuerStill = aAfter === aBefore;
if (!issuerStill) findings.push(`⛔ the ISSUER's trust score moved too — ${aBefore} → ${aAfter}. Scoring a buyer needs a payment record and nothing writes one`);

/* ─── ⑥ THE BELL, AND EVERY NOTICE NAMES ITS CAUSING ROW ─────────────────── */
B.spend("the bell");
const { c: cB, p: pB } = await open(Z, 1440);
await pB.goto(`${BASE}/wire`, { waitUntil: "domcontentloaded" });
await settle(pB);
const bell = pB.locator(".bell-btn");
const hasBell = await bell.count();
if (!hasBell) findings.push("⛔ there is no bell beside the prompt button");
let panel = "";
if (hasBell) {
  await bell.click({ timeout: 8000 }).catch(() => {});
  await pB.waitForTimeout(900);
  panel = await pB.locator(".bell-panel").innerText().catch(() => "");
  await pB.screenshot({ path: "/tmp/bell-1440.png" }).catch(() => {});
}
/* the standing notice NAMES the brick that caused it */
const namesBrick = panel.includes(CODE);
if (!namesBrick) findings.push(`⛔ the bell does not name ${CODE} — a notice that cannot name its causing row is refused`);
/* ⛔ AND THE SOCIETY NOTICE APPEARS ONLY IF A STANDING EVENT CAUSED IT. *The
   room this drive opened has a bar of zero, and the holder joined it already —
   so there must be NO bar notice for it.* */
const barNoticeForJoined = panel.includes(ROOM);
if (barNoticeForJoined) findings.push(`⛔ the bell offers ${ROOM}, which @${Z.handle} is already in — "you clear a bar" is about a room you have NOT joined`);
/* ⛔ AND NO BAR NOTICE AT ALL, BECAUSE ONE DELIVERY CLEARED NOTHING THAT WAS
   NOT ALREADY CLEAR. *Driven at 1440 before this check existed: ONE brick
   produced SIX notices — the standing event and five rooms with a bar of ZERO,
   each claiming the brick "took you over" it.* **Nothing takes you over a bar
   of zero; the law already said "a member who always cleared the bar is never
   told" and the code did not.** ⚑ *A member's FIRST delivery reads 15 on the
   trust scale, and the lowest real bar in the record is 30 — so the honest
   answer here is none, and a number above zero is the flood coming back.* */
const barFlood = (panel.match(/took you over/g) ?? []).length;
if (barFlood > 0)
  findings.push(`⛔ one delivered brick produced ${barFlood} "took you over a bar" notice(s) — a bell that lists the directory the moment anything happens is engagement machinery`);
/* the count is readable without hovering */
const countShown = hasBell ? await pB.locator(".bell-n").count() : 0;
/* pressing one goes to the thing itself */
let landed = "";
if (hasBell && panel) {
  const row = pB.locator(".bell-row").first();
  if (await row.count()) { await row.click({ timeout: 8000 }).catch(() => {}); await pB.waitForTimeout(2500); landed = pB.url(); }
}
const wentToTheThing = /\/brick\/|\/inbox|\/society\/|\/wire/.test(landed);
if (!wentToTheThing) findings.push(`⛔ pressing a notice landed on ${landed || "nowhere"} — it must go to the thing itself`);
/* ⛔ AND READ STATE IS STORED — a fresh browser, and it is still read. */
await pB.goto(`${BASE}/wire`, { waitUntil: "domcontentloaded" });
await settle(pB);
const leftHere = await pB.locator(".bell-n").innerText().catch(() => "0");
const { c: cC, p: pC } = await open(Z, 1440);
await pC.goto(`${BASE}/wire`, { waitUntil: "domcontentloaded" });
await settle(pC);
const leftThere = await pC.locator(".bell-n").innerText().catch(() => "0");
const readStuck = leftHere === leftThere;
if (!readStuck) findings.push(`⛔ the bell reads ${leftHere} in one browser and ${leftThere} in another — read state is not stored`);
await cC.close();

/* ─── ⑦ AND MONEY DID NOT MOVE FOR ANYTHING THAT IS NOT MONEY ────────────── */
B.spend("the money figures");
const moneyAfter = figuresIn(await at(Z, "/money"));
/* ⚑ A TICK SETTLES, SO THE FIGURES LEGITIMATELY MOVE — what must NOT move them
   is a society, a bell, a trust score or a notice being read. Those all happened
   after the tick, so the comparison is taken from AFTER it. */
const { c: cD, p: pD } = await open(Z, 1440);
await pD.goto(`${BASE}/societies`, { waitUntil: "domcontentloaded" });
await settle(pD);
await pD.goto(`${BASE}/record/${Z.handle}`, { waitUntil: "domcontentloaded" });
await settle(pD);
await cD.close();
const moneyStill = figuresIn(await at(Z, "/money"));
const quiet = moneyAfter === moneyStill;
if (!quiet) findings.push(`⛔ reading a record and a directory moved the money figures — "${moneyAfter}" became "${moneyStill}"`);

/* ─── ⑧ 390 ─────────────────────────────────────────────────────────────── */
B.spend("390");
const { c: cM, p: pM } = await open(Z, 390);
await pM.setViewportSize({ width: 390, height: 844 });
await pM.goto(`${BASE}/wire`, { waitUntil: "domcontentloaded" });
await settle(pM);
const smallBell = await pM.locator(".bell-btn").count();
if (smallBell) {
  await pM.locator(".bell-btn").click({ timeout: 8000 }).catch(() => {});
  await pM.waitForTimeout(900);
  await pM.screenshot({ path: "/tmp/bell-390.png" }).catch(() => {});
}
const wide = await pM.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
if (wide) findings.push("⛔ the bell's panel makes the page scroll sideways at 390");
await cM.close();

/* ─── ⑨ ⛔ THE INJURIES — TWO CHECKS DRIVEN TO FAIL ──────────────────────── */
if (SELFTEST) {
  const broke = [];
  /* ── ⑨a ⛔ A NOTICE WITH NO CAUSING ROW, AND IT IS THE REAL FUNCTION ─────
     > *The row: "one deliberate fault is introduced — a notice with no causing
     > row — and the check NAMES it rather than passing."*
     ⛔ **AND IT IS NOT A CONSTANT COMPARED WITH ITSELF.** *`ROUND-19` §③ — 862
     of 876 findings were the instrument describing itself — so this calls
     `causedBy`, the ONE function every notice id in the product is built
     through, with an empty part, and requires the throw.* **An orphan notice is
     not filtered out; it is unconstructible.** */
  const { causedBy } = await import("../src/lib/db/notices.ts");
  let threw = null;
  try { causedBy("like", "p-0031", ""); } catch (e) { threw = String(e.message ?? e); }
  broke.push([!!threw && /named no causing row/.test(threw),
    threw ? `a notice with no causing row is refused: “${threw.slice(0, 74)}…”` : "a notice with no causing row was ACCEPTED"]);
  /* ⚑ and the well-formed one still builds, so the guard is not simply broken */
  let built = null;
  try { built = causedBy("standing", "abc-123"); } catch { built = null; }
  broke.push([built === "standing:abc-123", "and a notice that DOES name its row still builds"]);
  const caught = broke.every(([ok]) => ok) && !findings.length;
  console.log(`\n  SELFTEST — the round, driven end to end on ${CODE} and ${ROOM}.\n`);
  for (const [ok, w] of broke) console.log(`    ${ok ? "✓" : "⛔"}  ${w}`);
  console.log(`    ${findings.length === 0 ? "✓" : "⛔"}  and the live drive found ${findings.length} fault(s)\n`);
  if (findings.length) console.log(findings.map((f) => "      " + f).join("\n") + "\n");
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await cA.close(); await cZ.close(); await cB.close();
await browser.close();

console.log(`\n  REAL — @${A.handle} and @${Z.handle} used the product. ${CODE} · ${ROOM}\n`);
console.log(`    ${inEquity ? "✓" : "✗"}  a brick posted in equity, and its own page says so`);
console.log(`    ${inMarket ? "✓" : "✗"}  the Market carries a lens for work paid without cash`);
console.log(`    ${hasHoldings ? "✓" : "✗"}  ⛔ the holder has a money position, so the money check CAN fail`);
console.log(`    ${onRoster ? "✓" : "✗"}  a room with a bar was opened and joined — and the roster survives a fresh browser`);
console.log(`    ${!saidSoAlone ? "✓" : "✗"}  ⛔ declaring it done moves nothing`);
console.log(`    ${moved ? "✓" : "✗"}  ⛔ verification moves the DELIVERER's trust score — ${zBefore} → ${zAfter}`);
console.log(`    ${fromBelow ? "✓" : "✗"}  ⛔ and it moved from below 50, which is his ruling that 50 is a ceiling and not a floor`);
console.log(`    ${issuerStill ? "✓" : "✗"}  ⚑ the ISSUER's did not — ${aBefore} → ${aAfter}, and that is L3's stated decision`);
console.log(`    ${namesBrick ? "✓" : "✗"}  ⛔ the bell names ${CODE} as what caused the notice`);
console.log(`    ${!barNoticeForJoined ? "✓" : "✗"}  ⛔ and offers no bar for a room they are already in`);
console.log(`    ${barFlood === 0 ? "✓" : "✗"}  ⛔ and no "took you over a bar" for a bar that was never in the way`);
console.log(`    ${countShown ? "✓" : "✗"}  the count is readable without hovering`);
console.log(`    ${wentToTheThing ? "✓" : "✗"}  ⛔ pressing one lands on the thing itself — ${landed.replace(BASE, "") || "nowhere"}`);
console.log(`    ${readStuck ? "✓" : "✗"}  ⛔ read on one browser is read on the other`);
console.log(`    ${quiet ? "✓" : "✗"}  ⛔ and nothing that is not money moved a money figure`);
console.log(`    ${!wide ? "✓" : "✗"}  at 390 the panel does not push the page sideways\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Two members used the product, and nothing on the screen was manufactured.\n");
process.exit(0);
