/* ─── ROUND 28 · L3 · WORK MOVES YOUR STANDING ─────────────────────────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a brand-new member's figure before
   and after one real delivery **that is then verified**."*

   > # ⛔ **AND THE TRAP THE BRIEF NAMED, WHICH THIS GATE IS SHAPED AROUND: `standing.ts` CACHED PER HANDLE AND NOTHING EVER CLEARED IT.**
   > *"A drive that reads the figure BEFORE the delivery poisons the process and
   > the second read returns the first value — a false red with nothing wrong
   > underneath."* **`forgetStanding()` exists now and the overlay calls it —
   > and this gate reads BEFORE anyway, because that is the assertion, so if the
   > cache ever comes back this is what finds it.**

   ⚑ **VERIFICATION IS WHAT COUNTS, NOT DELIVERY.** *`types.ts:19`: `delivered`
   is "holder says done, awaiting verification". An event on that is a member
   moving their own score by asserting they finished.* **So the drive ticks from
   BOTH sides and asserts nothing moved in between.**

   Run with the dev server up:  npm run standing                             */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 600, label: "standing", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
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

/* ⛔ THE FIGURE, READ THROUGH THE PRODUCT, IN A FRESH BROWSER EVERY TIME.
   *A reload is served from the same process; a new context asks the record.* */
const standingOf = async (cookies, handle) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(cookies);
  const p = await c.newPage();
  await p.goto(`${BASE}/record/${handle}`, { waitUntil: "domcontentloaded" });
  await settle(p);
  const t = await p.locator("main").innerText();
  await c.close();
  /* ⛔ `\s*` AND NOT `\s*\n\s*`. *The first version required a newline between
     the figure and the word — which is how the record's own panels render a
     figure ABOVE its label, and not how a sentence renders one inside it.*
     **A gate that assumes a layout is a gate about the layout.** */
  const acc = t.match(/([0-9]+)\s*(?:deliveries|delivery) accepted/i);
  return {
    /* "Nobody has ticked anything of yours" is the honest empty state */
    empty: /Nobody has ticked anything/i.test(t),
    delivered: acc ? Number(acc[1]) : 0,
    text: t,
  };
};

/* ─── ① TWO MEMBERS, AND A JOB BETWEEN THEM ─────────────────────────────── */
B.spend("an issuer and a holder join");
const ISSUER = await signIn(browser);
const HOLDER = await signIn(browser);

const cI = await browser.newContext({ viewport: { width: 1440, height: 1200 } });
await cI.addCookies(ISSUER);
const pI = await cI.newPage();
await pI.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pI);
const one = pI.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await pI.waitForTimeout(700); }
const post = pI.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if (await post.count() && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {}); await pI.waitForTimeout(3500);
}
const said = await pI.locator("main").innerText();
const at = said.indexOf("Posted —");
const code = at === -1 ? null : ([...said.slice(at).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) {
  console.log("\n  ⛔ COULD NOT MEASURE — nothing was posted, so there is no delivery to verify.\n");
  await browser.close(); process.exit(2);
}

/* ─── ② ⛔ THE FIGURE BEFORE — AND READING IT IS PART OF THE TEST ────────── */
B.spend("the holder's figure before");
const before = await standingOf(HOLDER, HOLDER.handle);
if (!before.empty) findings.push(`⛔ a brand-new member's record already claims accepted work — ${before.delivered}`);

/* ─── ③ TAKE IT, DELIVER IT — AND NOTHING MOVES YET ─────────────────────── */
B.spend("taken and declared done");
const cH = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cH.addCookies(HOLDER);
const pH = await cH.newPage();
await pH.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pH);
const took = await press(pH, /^Take it$/, "");
if (took) findings.push(`the holder could not take it: ${took}`);
await pH.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pH);
const declared = await press(pH, /^Declare it done$/, "");
if (declared) findings.push(`the holder could not declare it done: ${declared}`);

/* ⛔ THE HOLDER'S OWN SAY-SO IS NOT EVIDENCE. *An event on `delivered` is a
   member moving their own score by asserting they finished.* */
const midway = await standingOf(HOLDER, HOLDER.handle);
const stillEmpty = midway.empty;
if (!stillEmpty)
  findings.push("⛔ declaring it done moved the holder's own standing — a member cannot score themselves by saying they finished");

/* ─── ④ THE ISSUER TICKS, AND THE FIGURE MOVES ──────────────────────────── */
B.spend("verified");
await pI.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pI);
const ticked = await press(pI, /^Tick that it is done$/, "");
if (ticked) findings.push(`the issuer could not tick it: ${ticked}`);

const after = await standingOf(HOLDER, HOLDER.handle);
const moved = !after.empty && after.delivered >= 1;
if (!moved)
  findings.push(`⛔ the job was verified and @${HOLDER.handle}'s record still says nothing was ticked — no act writes standing`);

/* ⛔ AND IT NAMES THE JOB THAT MOVED IT. *The row: "a row that names which brick
   moved it."* */
const namesIt = after.text.includes(code);
if (!namesIt) findings.push(`⛔ the standing moved and the record does not name ${code} as what moved it`);

/* ⛔ AND THE SENTENCE DOES NOT CONTRADICT ITSELF. *Driven at 1440: the first
   version of this read* **"1 delivery accepted by 0 counterparties"** *—
   `acceptedBy` counted `APPROVALS`, the GENERATED approvals array, and a real
   tick writes the `ticks` table.* **A figure and the figure beside it are one
   read or they are two facts** — the same lesson `db/jobs.ts` taught in `L1`,
   one surface over. */
const by = after.text.match(/accepted by\s*([0-9]+)\s*counterpart/i);
const counted = by ? Number(by[1]) >= 1 : false;
if (!counted)
  findings.push(`⛔ the record says a delivery was accepted by ${by ? by[1] : "an unreadable number of"} counterparties — the sentence contradicts itself`);

/* ─── ⑤ ⛔ AND IT CANNOT BE COUNTED TWICE ────────────────────────────────── */
B.spend("ticking it again");
await pI.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(pI);
await press(pI, /^Tick that it is done$/, "");
const twice = await standingOf(HOLDER, HOLDER.handle);
const once = twice.delivered === after.delivered;
if (!once) findings.push(`⛔ one job counted ${twice.delivered} times against ${after.delivered} — a completion is being accumulated`);

if (SELFTEST) {
  const caught = before.empty && stillEmpty && moved && namesIt && counted && once;
  console.log(`\n  SELFTEST — the five things a standing figure has to survive, on ${code}.\n`);
  console.log(`    ${before.empty ? "✓" : "⛔"}  a brand-new member's record claims nothing`);
  console.log(`    ${stillEmpty ? "✓" : "⛔"}  declaring it done moves nothing — the holder's say-so is not evidence`);
  console.log(`    ${moved ? "✓" : "⛔"}  verification moves it`);
  console.log(`    ${namesIt ? "✓" : "⛔"}  and the row names the job that moved it`);
  console.log(`    ${counted ? "✓" : "⛔"}  and it counts who accepted it`);
  console.log(`    ${once ? "✓" : "⛔"}  and one job counts once\n`);
  console.log(`  ${caught ? "✓  as they use their account, things fall into place." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  STANDING — @${HOLDER.handle} delivered ${code} for @${ISSUER.handle}, and it was verified\n`);
console.log(`    ${before.empty ? "✓" : "✗"}  before: the record claims nothing, which is the honest answer`);
console.log(`    ${stillEmpty ? "✓" : "✗"}  ⛔ declaring it done moves nothing — a member cannot score themselves`);
console.log(`    ${moved ? "✓" : "✗"}  ⛔ verification moves it — ${after.delivered} accepted`);
console.log(`    ${namesIt ? "✓" : "✗"}  ⛔ and the record names ${code} as what moved it`);
console.log(`    ${counted ? "✓" : "✗"}  ⛔ and counts who accepted it — not “accepted by 0 counterparties”`);
console.log(`    ${once ? "✓" : "✗"}  ⛔ and ticking again counts nothing — one job, one completion\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  As they use their account, things fall into place.\n");
process.exit(0);
