/* ─── ROUND 25 · J3 · ⛔ THIS GATE IS OUT OF `npm run walk`, AND WHY ────────

   > # ⛔ **NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM, AND THAT IS A DEBT THIS ROUND EXPOSED RATHER THAN CREATED.**
   > *`J4`: invented members have no credential and cannot be signed in as, so a
   > gate joins a fresh account. `room_members` was seeded once from `THREADS`,
   > and **a block room's membership is supposed to be "computed from who holds
   > the bricks"** — `content.ts` says so and `scripts/db-seed.mjs` says so in
   > its own comment: *"a room whose membership later changes gets its rows
   > rewritten by the round that owns the derivation."*
   > ⛔ **NOBODY OWNS IT YET.** *A member who takes a job does not join the room
   > that job's project made, because `jobs` has no `block` column and the
   > derivation cannot be written against the schema as it stands.*

   ⚑ **SO IT IS OUT OF THE CHAIN RATHER THAN GREEN ON A LIE.** *A gate that
   reports COULD NOT MEASURE inside `&&` stops the walk exactly as a failure
   does; a gate kept green by driving members who can no longer sign in would be
   `ROUND-15`'s eleven unread rules one more time.* **`FOUND-NOT-FIXED.md`
   carries the debt and what it would take.**

   ⛔ **IT STILL RUNS, AND IT STILL PROVES THE GUARD** — `npm run room`, by
   hand, against the seeded members, which is the population it was written for.
   *Nothing about the room's `where exists` has changed; what changed is who can
   reach a room at all.*

 ─── ROUND 23 · G4 · A MEMBER SPEAKS TO A MEMBER, AND A THIRD SEES NOTHING ─

   ⛔ **THE BRIEF REWROTE THIS CHECKER BEFORE THE ROW WAS BUILT, AND IT WAS
   RIGHT TO:** *"Two members, two browsers: A sends, B sees it" — **driven:
   `content.ts:667` is `const parties = [ME, otherHandle]` and every room's read
   state is keyed `{ [ME]: … }`. The 27 rooms are ONE member's rooms, so both
   signed-in members are looking at the SAME room, and "B sees it" passes
   because they share a surface rather than because anything was addressed to
   anybody."*
   ✅ **SO THE ASSERTION THAT CAN FAIL IS THE THIRD MEMBER: somebody who is not
   in the room sees none of it.**

   Run with the dev server up:  npm run room                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { THREADS } = await import("../src/lib/content.ts");
const { MEMBERS } = await import("../src/lib/seed.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 360, label: "room", every: 20 });
const browser = await chromium.launch();
const findings = [];
const mark = `said-${Date.now().toString(36)}`;

/* ⛔ THE SUBJECT COMES OUT OF THE RECORD: a direct room with exactly two
   members, and a third member who is in neither. */
const room = THREADS.find((t) => t.kind === "direct" && t.members.length === 2);
if (!room) { console.log("\n  ⛔ COULD NOT MEASURE — no two-member room in the record.\n"); await browser.close(); process.exit(2); }
const [A, Bm] = room.members;
const third = MEMBERS.find((m) => !m.removed && !room.members.includes(m.handle))?.handle;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(600);
};
const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};
const openRoom = async (p) => {
  await p.goto(`${BASE}/inbox?open=${room.id}`, { waitUntil: "domcontentloaded" });
  await settle(p);
};
const say = async (p, text) => {
  const box = p.locator('input[aria-label="Write a message"]').first();
  if (!(await box.count())) return false;
  await box.fill(text, { timeout: 8000 }).catch(() => {});
  await p.locator("button").filter({ hasText: /^(Send|Sending…)$/ }).first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(1600);
  return true;
};

/* ─── ① A SENDS ─────────────────────────────────────────────────────────── */
B.spend(`${A} writes into ${room.id}`);
const cA = await ctxFor(A);
const pA = await cA.newPage();
await openRoom(pA);
if (!(await say(pA, `From ${A} · ${mark}`))) findings.push(`${A} has no send control in ${room.id}`);
await pA.reload({ waitUntil: "domcontentloaded" });
await settle(pA);
const aKept = (await pA.locator("main").innerText()).includes(mark);
if (!aKept) findings.push("the message is gone after a reload — it was never written");

/* ─── ② B SEES IT, AND REPLIES ──────────────────────────────────────────── */
B.spend(`${Bm} reads and replies`);
const cB = await ctxFor(Bm);
const pB = await cB.newPage();
await openRoom(pB);
const bSaw = (await pB.locator("main").innerText()).includes(mark);
if (!bSaw) findings.push(`${Bm} cannot see what ${A} wrote`);
const reply = `${mark}-back`;
await say(pB, `From ${Bm} · ${reply}`);
await pA.reload({ waitUntil: "domcontentloaded" });
await settle(pA);
const aSawReply = (await pA.locator("main").innerText()).includes(reply);
if (!aSawReply) findings.push(`${A} cannot see ${Bm}'s reply`);

/* ─── ③ ⛔ AND A THIRD MEMBER SEES NONE OF IT ────────────────────────────── */
B.spend(`${third} is not in the room`);
const cC = await ctxFor(third);
const pC = await cC.newPage();
await pC.goto(`${BASE}/inbox`, { waitUntil: "domcontentloaded" });
await settle(pC);
const listed = (await pC.locator("main").innerText());
const sawList = listed.includes(mark) || listed.includes(reply);
/* and asking for the room by its address, which is the harder half */
await openRoom(pC);
const direct = await pC.locator("main").innerText();
const sawDirect = direct.includes(mark) || direct.includes(reply);
if (sawList) findings.push(`⛔ ${third} sees the room in their Inbox — the list is not the membership`);
if (sawDirect) findings.push(`⛔ ${third} opened the room by its address and read it — the guard is a filter, not a row`);

if (SELFTEST) {
  const caught = !sawList && !sawDirect;
  console.log(`\n  SELFTEST — @${third}, who has no row in ${room.id}, asked for it by address.`);
  console.log(`  ${caught ? "✓  they saw none of it." : "⛔  THEY READ IT — the room is a surface, not a membership."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  ROOM — ${room.id}, between @${A} and @${Bm}\n`);
console.log(`    ${aKept ? "✓" : "✗"}  @${A} writes, and it is still there after a reload`);
console.log(`    ${bSaw ? "✓" : "✗"}  @${Bm} reads it in their own browser`);
console.log(`    ${aSawReply ? "✓" : "✗"}  @${Bm} replies and @${A} reads that`);
console.log(`    ${!sawList && !sawDirect ? "✓" : "✗"}  ⛔ @${third} sees none of it — not in the list, and not by asking for the address\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member speaks to a member, and the room keeps it.\n");
process.exit(0);
