/* ─── ROUND 21 · D6 · NAMING SOMEBODY IS A REFERENCE, NOT A PIECE OF TEXT ────

   ⛔ **THE ROW'S OWN CHECKER, AND THE FIRST LINE OF IT COULD NOT RUN BEFORE
   THIS ROUND:** *tag two members in one post — which `person?: string`, being
   singular, cannot express.*

   **WHAT IT DRIVES, IN THE ORDER IT MATTERS:**
     ① two members in ONE post, one named through the CONTROL and one typed —
        both doors, because a feature reachable only by knowing `@` does
        something is not shipped (`npm run reach`'s rule);
     ② the rendered post LINKS TO BOTH RECORDS;
     ③ ⛔ **a handle and a code that resolve to NOTHING are not linked** — the
        assertion that cannot be satisfied by the fault. *A renderer that finds
        `@ines` with a regex would link `@nobody-at-all` too; this one draws
        only what `post_refs` holds, so the absence of a link IS the proof.*
     ④ the consent ruling: a member who has not opened `mayTagIntoWork` is
        refused BY NAME when the post also names a job, and the post still goes;
     ⑤ **the path his message is about** — from the sentence to the job to the
        Clerk, walked rather than claimed;
     ⑥ the named member, in their own browser, is TOLD;
     ⑦ and the same row read backwards, on their record.

   ⚑ **THE ROWS STORING IDS AND THE RENAME TEST ARE `scripts/db-mentions.mjs`**,
   which opens the database behind the server's back and therefore cannot run
   while the server is up — `D5`'s finding, and the reason `db:verify` exists.

   Run with the dev server up:  npm run mentions                             */
import "./_ts.mjs";
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const { MEMBERS, BRICKS } = await import("../src/lib/seed.ts");
const SELFTEST = process.argv.includes("--selftest");

const B = budget({ seconds: 360, label: "mentions", every: 20 });
const browser = await chromium.launch();
const findings = [];
const mark = `mention-${Date.now().toString(36)}`;

/* ⛔ THE SUBJECTS COME OUT OF THE RECORD, NEVER OFF A LIST IN THIS FILE. The
   consent field is the thing being tested; hard-coding a handle that happens to
   have it today is a gate that goes green when the seed re-rolls. */
const open = MEMBERS.filter((m) => !m.removed && m.consent.mayTagIntoWork && m.handle !== "ines");
const shut = MEMBERS.find((m) => !m.removed && !m.consent.mayTagIntoWork && m.handle !== "pantara");
const [, two] = open;
const job = BRICKS.find((b) => b.state === "open");
if (!two || !shut || !job) {
  console.log("\n  ⛔ COULD NOT MEASURE — the record no longer holds the two consents this drives.\n");
  process.exit(2);
}

const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};
const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(450);
};
const openComposer = async (p) => {
  await p.locator('button:has-text("Say something, ask for something")').first()
    .click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(350);
};
const say = async (p) => {
  const go = p.locator("button").filter({ hasText: /^(Say|Ask|Posting…)$/ }).last();
  const ok = await go.click({ timeout: 8000 }).then(() => true).catch(() => false);
  if (!ok) findings.push("could not find the post control — the gate could not even try");
  await p.waitForTimeout(1600);
  const refused = await p.locator(".cmp-refused").first().innerText().catch(() => null);
  if (refused) findings.push(`the write was refused: ${refused}`);
};

/* ─── ① TWO MEMBERS IN ONE POST — one by the control, one typed ──────────── */
/* ⛔ ROUND 25 · J3 · THE MEMBER WHO IS TOLD IS ONE THIS RUN MADE. *Step ⑥ signs
   in AS the named member to read their own Wire, and after `J4` an invented
   member cannot be signed in as at all.* **So the post names an account the
   drive joined**, which the composer's picker finds exactly as it finds any
   other member — it reads the record, and a joined member is in it.
   > ⛔ **AND THE TWO ROLES ARE SWAPPED, WHICH IS A PRODUCT FINDING AND NOT A
   > CONVENIENCE.** *Driven: the composer's people search could not find the
   > joined account at all.* **`E2` ruled that a member who joins goes into
   > `MEMBER_BY_HANDLE` and NOT into `MEMBERS`** — resolvable everywhere,
   > absent from the derived population — *and the picker reads the population.*
   > **So a real member can be named by TYPING and cannot be found in the
   > search**, which is fine while every member is seeded and is not fine from
   > the round that makes them all real. `FOUND-NOT-FIXED.md` carries it.
   ⚑ *So the picker names a seeded member and the typed mention names the one
   this run made — one of each, which still proves the two read the same rows.* */
B.spend("a member who can be signed in as");
const toldCookies = await signIn(browser);
const one = { handle: toldCookies.handle };

const a = await ctxFor("ines");
const p = await a.newPage();
await p.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await settle(p);
B.spend("name two members in one post");
await openComposer(p);

const box = p.locator("textarea").first();
await box.click({ timeout: 8000 }).catch(() => {});
await box.fill(`Two of you at once · ${mark}`, { timeout: 8000 }).catch(() => {});

/* the CONTROL — refero screen 76eab7dd (Cushion): a button in the composer's
   own footer opening a people search under itself */
const pickOpened = await p.locator("button.name-go").first()
  .click({ timeout: 8000 }).then(() => true).catch(() => false);
if (!pickOpened) findings.push("there is no control for naming somebody — the only door is knowing that @ does something");
await p.waitForTimeout(350);
await p.locator(".name-q").fill(two.handle).catch(() => {});
await p.waitForTimeout(300);
const picked = await p.locator(`.name-list button:has-text("@${two.handle}")`).first()
  .click({ timeout: 6000 }).then(() => true).catch(() => false);
if (!picked) findings.push(`the picker could not name @${two.handle}`);
await p.waitForTimeout(250);
/* and the other one TYPED, because the sentence is the truth and not this
   control's state */
await box.fill(`${await box.inputValue()} @${one.handle} @nobody-at-all ZZ-9999`.trim()).catch(() => {});
await p.waitForTimeout(400);

/* the consequence, stated BEFORE the press — round fifteen's rule */
const preview = await p.locator(".cmp, form, div").first().innerText().catch(() => "");
const said = await p.locator("main").innerText();
if (!said.includes("This post names")) findings.push("the composer does not say what the post will name before the press");
if (!/nobody on the platform answers to that handle/i.test(said))
  findings.push("the composer does not say that @nobody-at-all will stay as words");

await say(p);

/* ─── ② THE RENDERED POST LINKS TO BOTH RECORDS ─────────────────────────── */
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const article = p.locator("article").filter({ hasText: mark }).first();
const hrefs = await article.locator("a.named").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
const linksOne = hrefs.includes(`/record/${one.handle}`);
const linksTwo = hrefs.includes(`/record/${two.handle}`);
if (!linksOne) findings.push(`the post does not link to /record/${one.handle}`);
if (!linksTwo) findings.push(`the post does not link to /record/${two.handle}`);

/* ─── ③ AND WHAT RESOLVED TO NOTHING IS NOT LINKED ──────────────────────── */
const text = await article.innerText();
const linkedText = (await article.locator("a.named").allInnerTexts()).join(" ");
if (!text.includes("@nobody-at-all"))
  findings.push("the words a member typed were not kept — a handle that resolves to nobody is still what they wrote");
if (/nobody-at-all/.test(linkedText))
  findings.push("⛔ a handle that resolves to NOBODY is drawn as a link — the renderer is reading the text, not the row");
if (/ZZ-9999/.test(linkedText))
  findings.push("⛔ a code that names no job is drawn as a link — the renderer is reading the text, not the row");

/* ─── ④ THE CONSENT RULING, SPENT WHERE IT APPLIES ──────────────────────── */
B.spend("the consent ruling");
const mark2 = `${mark}-work`;
await openComposer(p);
const box2 = p.locator("textarea").first();
await box2.click({ timeout: 8000 }).catch(() => {});
await box2.fill(`Somebody for ${job.code} · ${mark2} @${shut.handle}`, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(500);
const beforePress = await p.locator("main").innerText();
if (!/has not opened being tagged into work/i.test(beforePress))
  findings.push(`naming @${shut.handle} beside ${job.code} is not refused before the press`);
await say(p);
await p.reload({ waitUntil: "domcontentloaded" });
await settle(p);
const art2 = p.locator("article").filter({ hasText: mark2 }).first();
const hrefs2 = await art2.locator("a.named").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
if (!hrefs2.includes(`/brick/${job.code}`)) findings.push(`the post does not link to /brick/${job.code}`);
if (hrefs2.includes(`/record/${shut.handle}`))
  findings.push(`⛔ @${shut.handle} was tagged into work without having opened it — the consent is not being read`);

/* ─── ⑤ THE PATH: THE SENTENCE → THE JOB → THE CLERK ────────────────────── */
B.spend("the sentence to the job to the Clerk");
await art2.locator(`a.named[href="/brick/${job.code}"]`).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForURL((u) => u.pathname.startsWith("/brick/"), { timeout: 12000 }).catch(() => {});
await settle(p);
const onJob = p.url().includes(`/brick/${job.code}`);
if (!onJob) findings.push("following the job out of the sentence did not land on the job");
const clerkDoor = p.locator('a[href^="/clerk"]').first();
const toClerk = await clerkDoor.count().catch(() => 0);
if (!toClerk) findings.push("the job carries no door to the Clerk — the path his message asks for stops here");
let clerkSaysJob = false;
if (toClerk) {
  await clerkDoor.click({ timeout: 8000 }).catch(() => {});
  await p.waitForURL((u) => u.pathname.startsWith("/clerk"), { timeout: 12000 }).catch(() => {});
  await settle(p);
  /* ⚑ THE CLERK IS AN OPERATOR SURFACE AND A STANDARD MEMBER MEETS ITS GATE.
     That is a pre-existing product ruling, not a missing link — so the walk
     goes through the gate's own preview, which now carries the job it was sent
     rather than dropping it. */
  const gate = p.locator('a[href^="/clerk?preview=1"]').first();
  if (await gate.count().catch(() => 0)) {
    await gate.click({ timeout: 8000 }).catch(() => {});
    await settle(p);
  }
  const clerk = await p.locator("main").innerText().catch(() => "");
  clerkSaysJob = clerk.includes(job.code);
  if (!clerkSaysJob)
    findings.push(`the Clerk does not name ${job.code} — it was followed here from that job and opened somebody else's document`);
}

/* ─── ⑥ THE NAMED MEMBER IS TOLD, IN THEIR OWN BROWSER ──────────────────── */
B.spend("the named member is told");
const b2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await b2.addCookies(toldCookies);
const p2 = await b2.newPage();
await p2.goto(BASE + "/wire", { waitUntil: "domcontentloaded" });
await settle(p2);
const theirs = await p2.locator("main").innerText();
const told = /named you in a post/.test(theirs);
if (!told) findings.push(`@${one.handle} is not told they were named — the notice is claimed and not built`);

/* ─── ⑦ AND THE ROW READ BACKWARDS, ON THEIR RECORD ─────────────────────── */
await p2.goto(`${BASE}/record/${one.handle}`, { waitUntil: "domcontentloaded" });
await settle(p2);
const record = await p2.locator("main").innerText();
const backwards = record.includes("Named in") && record.includes(mark);
if (!backwards) findings.push(`/record/${one.handle} does not carry the post that names them`);

if (SELFTEST) {
  /* ⛔ THE GATE DRIVEN TO FAIL: ask it for a member the post never named. A
     check that has only ever printed ✓ is eleven unread rules one more time. */
  const never = MEMBERS.find((m) => m.handle !== one.handle && m.handle !== two.handle && !open.includes(m));
  const caught = !hrefs.includes(`/record/${never.handle}`);
  console.log(`\n  SELFTEST — asking for @${never.handle}, who was never named.`);
  console.log(`  ${caught ? "✓  the link assertion says no." : "⛔  IT SAID YES — the assertion reads nothing."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  MENTIONS — two members in one post, marked ${mark}\n`);
console.log(`    ${linksOne && linksTwo ? "✓" : "✗"}  two members in ONE post, one by the control and one typed, both linked`);
console.log(`    ${/nobody-at-all|ZZ-9999/.test(linkedText) ? "✗" : "✓"}  a handle and a code that resolve to nothing are NOT linked — the row is the source, not the text`);
console.log(`    ${hrefs2.includes(`/brick/${job.code}`) && !hrefs2.includes(`/record/${shut.handle}`) ? "✓" : "✗"}  @${shut.handle} has not opened mayTagIntoWork: refused beside ${job.code}, by name`);
console.log(`    ${onJob && toClerk && clerkSaysJob ? "✓" : "✗"}  the sentence → ${job.code} → the Clerk, walked, and the Clerk names that job`);
console.log(`    ${told ? "✓" : "✗"}  @${one.handle} opens their own Wire and is told`);
console.log(`    ${backwards ? "✓" : "✗"}  and the same row backwards — /record/${one.handle} carries it\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A post names a person and a job, and every surface that knows them draws them.\n");
process.exit(0);
