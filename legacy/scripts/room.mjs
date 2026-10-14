/* ─── ROUND 33 · R-TALK · TWO MEMBERS REACH EACH OTHER, AND A THIRD DOES NOT ─

   > # ⛔ **ROUND 25 TOOK THIS GATE OUT OF THE WALK, AND SAID EXACTLY WHY:**
   > *"NO MEMBER WHO CAN SIGN IN IS IN ANY ROOM."* **`J4`: invented members have
   > no credential and cannot be signed in as; `room_members` was seeded once
   > from `THREADS`, and every one of those members is invented.** *It was kept
   > out of the chain rather than green on a lie —* `FOUND-NOT-FIXED.md` *has
   > carried the debt since.*

   ⛔ **`reachAMember` ENDS THAT DEBT, SO THIS GOES BACK IN THE CHAIN.** *Driven
   before the act existed: `grep -rn "insert into room_members" src/` returned
   NOTHING — the product had a write path, a read path, a guard and a gate for
   messaging, and no way to create the row all four ask about.*

   ⚑ **AND THE DEBT ROUND 25 NAMED IS NOT THE ONE THIS CLOSES.** *A BLOCK room's
   membership — "computed from who holds the bricks" — still cannot be derived:
   `jobs` has no `block` column, re-driven on this run.* **That stays in
   `FOUND-NOT-FIXED.md`; this gate is about two people, not about a project.**

   ⛔ **THE TRAP THE ROW NAMES, AND THE REASON THIS DRIVES BRAND-NEW ACCOUNTS:**
   *`inbox/page.tsx` falls back to the `THREADS` fixture when `roomsFor` returns
   nothing **and when it throws** — the `catch` is silent, so "no rooms" and
   "the read threw" draw the identical empty screen.* **And its filter has a
   second branch keyed to the `MEMBERSHIPS` fixture, which a brand-new account
   is not in — read as `ME` the fixture pours through and the row looks
   finished.**

     npm run room                                                          */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 420, label: "room", every: 20 });
const findings = [];
const browser = await chromium.launch();

const asMember = async () => {
  const creds = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addCookies(creds.cookies ?? creds);
  const page = await ctx.newPage();
  return { ctx, page, handle: creds.handle ?? null };
};

/* ─── ① TWO BRAND-NEW ACCOUNTS, AND ONE REACHES THE OTHER ─────────────────── */
B.spend("two accounts made through the door");
const A = await asMember();
const Bm = await asMember();
if (!A.handle || !Bm.handle) {
  console.log("\n  ⛔ COULD NOT MEASURE — the door did not name the accounts it made.\n");
  await browser.close(); process.exit(2);
}

const SAID = `a gate said this at ${Date.now()}`;
await A.page.goto(`${BASE}/pair/${Bm.handle}`, { waitUntil: "domcontentloaded" });
await A.page.waitForTimeout(2400);
const opener = A.page.locator("button", { hasText: /^Say something to / }).first();
const hasControl = (await opener.count()) > 0;
if (!hasControl) findings.push(`⛔ \`/pair/${Bm.handle}\` offers no way to say anything — the page's whole subject is two members`);
else {
  await opener.click({ timeout: 8000 }).catch(() => {});
  await A.page.locator("textarea").first().fill(SAID, { timeout: 8000 }).catch(() => {});
  await A.page.locator("button", { hasText: /^Send it$/ }).first().click({ timeout: 8000 }).catch(() => {});
  await A.page.waitForTimeout(2600);
}

/* ─── ② ⛔ BOTH OF THEM SEE IT ────────────────────────────────────────────── */
B.spend("both of them see it");
const sees = async (m) => {
  await m.page.goto(`${BASE}/inbox`, { waitUntil: "domcontentloaded" });
  await m.page.waitForTimeout(2400);
  return (await m.page.locator("main").innerText().catch(() => "")).includes(SAID);
};
const aSees = await sees(A);
const bSees = await sees(Bm);
if (!aSees) findings.push("⛔ the member who said it does not see it on their own Inbox");
if (!bSees) findings.push("⛔ the member it was said TO does not see it — the room has one member in it, which is the state this row exists to end");

/* ─── ③ ⛔ AND A THIRD SEES NO TRACE OF IT, ON ANY SURFACE ────────────────── */
B.spend("a third sees nothing");
const C = await asMember();
const leaked = [];
for (const url of ["/inbox", `/pair/${A.handle}`, `/pair/${Bm.handle}`, `/record/${A.handle}`, "/wire"]) {
  await C.page.goto(`${BASE}${url}`, { waitUntil: "domcontentloaded" }).catch(() => {});
  await C.page.waitForTimeout(1600);
  if ((await C.page.locator("body").innerText().catch(() => "")).includes(SAID)) leaked.push(url);
}
if (leaked.length) findings.push(`⛔ a third member, party to nothing, reads it on ${leaked.join(", ")}`);

/* ─── ④ ⛔ AND A SECOND PRESS DOES NOT MAKE A SECOND ROOM ─────────────────── */
B.spend("pressing twice");
const rooms = async (m) => {
  await m.page.goto(`${BASE}/inbox`, { waitUntil: "domcontentloaded" });
  await m.page.waitForTimeout(2200);
  const t = await m.page.locator("main").innerText().catch(() => "");
  return (t.match(new RegExp(Bm.handle, "g")) ?? []).length;
};
const before = await rooms(A);
await A.page.goto(`${BASE}/pair/${Bm.handle}`, { waitUntil: "domcontentloaded" });
await A.page.waitForTimeout(2200);
const again = A.page.locator("button", { hasText: /^Say something to / }).first();
if (await again.count()) {
  await again.click({ timeout: 8000 }).catch(() => {});
  await A.page.locator("textarea").first().fill("and a second line", { timeout: 8000 }).catch(() => {});
  await A.page.locator("button", { hasText: /^Send it$/ }).first().click({ timeout: 8000 }).catch(() => {});
  await A.page.waitForTimeout(2600);
}
const after = await rooms(A);
if (after > before + 1) findings.push(`⛔ a second message made a second room — ${before} → ${after}`);

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  ROOM — @${A.handle} and @${Bm.handle}, both made through the front door\n`);
console.log(`    ${t(hasControl)}  ⛔ \`/pair\` offers a way to say something`);
console.log(`    ${t(aSees)}  the one who said it sees it`);
console.log(`    ${t(bSees)}  ⛔ and the one it was said TO sees it — a room with two members in it`);
console.log(`    ${t(!leaked.length)}  ⛔ and @${C.handle ?? "a third"}, party to nothing, sees no trace on five surfaces`);
console.log(`    ${t(after <= before + 1)}  ⛔ and a second message does not make a second room\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member can reach a member, and a third sees nothing.\n");
process.exit(0);
