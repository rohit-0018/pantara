/* ─── ROUND 37 · N3 · COUNTED WHERE THEY ACTUALLY DID SOMETHING ────────────

   ⛔ **A MEMBER WHO JOINED AT THE DOOR WAS STRUCTURALLY INVISIBLE, AND IT WAS
   DELIBERATE.** *`db/members.ts` resolves them into `MEMBER_BY_HANDLE` and never
   into `MEMBERS`, because a first attempt that pushed into `MEMBERS` broke
   `/record/bea/followers` — declared 53, rendered 57 — the follower graph being
   DERIVED over `MEMBERS`.*

   > # ⛔ **SO THE PUSH IS INTO `ACTIVE`, WHICH IS A SEPARATE ARRAY THAT TEN CALL SITES COUNT AND `social.ts` DOES NOT READ.**
   > *A census can see them without a single edge being invented.*

   ⛒ **TWO CONDITIONS AND THIS GATE DRIVES BOTH DIRECTIONS OF EACH.** *They must
   have DONE something — the row's END is "counted where they actually did
   something", not "counted for existing" — and they must have SAID YES.*
   ⛔ **`shownInNetwork` was hardcoded `false` and written nowhere**, so "on
   their own consent terms" had no terms to express; the fourth answer exists
   now and this drives it from the member's own editor.

     npm run counted                                                         */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 480, label: "counted", every: 20 });
const findings = [];
const browser = await chromium.launch();
const settleOn = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1500);
};
/* ⛔ THE CENSUS FIGURE THIS ROW IS ABOUT, READ OFF THE PAGE THAT DECLARES IT. */
const census = async (p) => {
  await p.goto(`${BASE}/network`, { waitUntil: "domcontentloaded" });
  await settleOn(p);
  const t = await p.locator("main").innerText().catch(() => "");
  const m = t.match(/(\d[\d,]*)\s*\n?\s*people with no line yet/i);
  return m ? Number(m[1].replace(/,/g, "")) : null;
};

/* ─── ① A MEMBER WHO HAS DONE NOTHING IS COUNTED NOWHERE ─────────────────── */
B.spend("a member who has done nothing");
const a = await signIn(browser);
const ctxA = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctxA.addCookies(a.cookies ?? a);
const pa = await ctxA.newPage();
const before = await census(pa);
if (before === null) { console.log("\n  ⛔ COULD NOT MEASURE — /network does not declare 'people with no line yet'.\n"); await browser.close(); process.exit(2); }

/* ─── ② THEY SAY YES, AND STILL HAVE DONE NOTHING ────────────────────────── */
B.spend("they consent, having done nothing");
await pa.goto(`${BASE}/you`, { waitUntil: "domcontentloaded" }).catch(() => {});
await settleOn(pa);
let sel = pa.locator("select[aria-label='counted in the network']").first();
if (!(await sel.count())) {
  await pa.goto(`${BASE}/record/${a.handle}`, { waitUntil: "domcontentloaded" });
  await settleOn(pa);
  sel = pa.locator("select[aria-label='counted in the network']").first();
}
const hasControl = (await sel.count()) > 0;
if (!hasControl) findings.push("⛔ a member has no way to say whether they are counted — `shownInNetwork` is read by three files and written by nothing");
else { await sel.selectOption("Yes").catch(() => {}); await pa.waitForTimeout(2500); }

const afterConsent = await census(pa);
const quietWhenIdle = afterConsent === before;
if (!quietWhenIdle) findings.push(`⛔ the census moved on consent alone — ${before} → ${afterConsent}. The row counts a member where they DID something, not where they exist`);

/* ─── ③ AND THEN THEY DO SOMETHING ───────────────────────────────────────── */
B.spend("they post work");
await pa.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settleOn(pa);
const box = pa.locator("textarea, input[type=text]").first();
if (await box.count()) {
  await box.fill("I want a settlement layer for perps clearing on mainnet").catch(() => {});
  await pa.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first().click().catch(() => {});
  await pa.waitForTimeout(4500); await settleOn(pa);
  const agree = pa.locator("button").filter({ hasText: /^Agree it · \d+ jobs?$/ }).first();
  if (await agree.count()) {
    await agree.click().catch(() => {});
    const yes = pa.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
    await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    if (await yes.count()) await yes.click().catch(() => {});
    await pa.waitForTimeout(4200);
  }
}
const afterWork = await census(pa);
const counted = afterWork !== null && afterWork > (afterConsent ?? 0);
if (!counted) findings.push(`⛔ @${a.handle} posted work and the census did not move — ${afterConsent} → ${afterWork}. Ten call sites count ACTIVE and none of them can see a real member`);

/* ─── ④ ⛒ AND A SECOND MEMBER WHO SAID NOTHING STAYS OUT ─────────────────── */
B.spend("a second member, who said nothing");
const b = await signIn(browser);
const ctxB = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctxB.addCookies(b.cookies ?? b);
const pb = await ctxB.newPage();
await pb.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settleOn(pb);
const box2 = pb.locator("textarea, input[type=text]").first();
if (await box2.count()) {
  await box2.fill("I want a settlement layer for perps clearing on mainnet").catch(() => {});
  await pb.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first().click().catch(() => {});
  await pb.waitForTimeout(4500); await settleOn(pb);
  const agree2 = pb.locator("button").filter({ hasText: /^Agree it · \d+ jobs?$/ }).first();
  if (await agree2.count()) {
    await agree2.click().catch(() => {});
    const y2 = pb.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
    await y2.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
    if (await y2.count()) await y2.click().catch(() => {});
    await pb.waitForTimeout(4200);
  }
}
const afterSilent = await census(pb);
const silenceHeld = afterSilent === afterWork;
if (!silenceHeld) findings.push(`⛔ @${b.handle} never consented and the census moved anyway — ${afterWork} → ${afterSilent}. In this record silence is refusal`);

await browser.close();
const t = (x) => (x ? "✓" : "✗");
console.log(`\n  COUNTED — "people with no line yet" on /network: ${before} → ${afterConsent} → ${afterWork} → ${afterSilent}\n`);
console.log(`    ${t(hasControl)}  ⛔ a member can say whether they are counted — the answer was a constant`);
console.log(`    ${t(quietWhenIdle)}  ⛒ saying yes alone moves nothing — they have done nothing yet`);
console.log(`    ${t(counted)}  ⛔ and posting work puts @${a.handle} in the census that describes the people here`);
console.log(`    ${t(silenceHeld)}  ⛒ and @${b.handle}, who said nothing, stays out — silence is refusal\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A member is counted where they actually did something, and only if they said so.\n");
process.exit(0);
