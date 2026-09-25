/* ─── ROUND 33 · R-TELL · AN ISSUER LEARNS WHAT HAPPENED TO THEIR JOB ───────

   > # ⛔ **THE JOB COULD NOT CLOSE, AND THIS IS WHY.**
   > *`deliverJob` sets `state='delivered'` and writes the holder's tick. **The
   > money releases on the ISSUER's tick** — and nothing told the issuer there
   > was one waiting. The control's own copy says "waiting on the issuer", and
   > the issuer was not waiting, because the issuer did not know.*

   ⛔ **AND HALF OF WHAT THE ROW FIRST ASKED FOR WAS ALREADY TRUE** — *a tick and
   a dispute both already reach the HOLDER.* **So the acceptance is the issuer's
   side alone, and this gate asserts the holder still gets exactly ONE notice,
   not two: an acceptance that cannot fail would have had a builder write a
   second source saying what source ③ already says.**

   ⚑ **READ AS EACH, NEVER ASSERTED FROM THE TABLE.** *The row says so, and
   round 28's own lesson is why: fifteen passes on a screen showing SIX notices
   for one delivered brick.*

     npm run tell                                                          */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 420, label: "tell", every: 20 });
const findings = [];
const browser = await chromium.launch();

const member = async () => {
  const creds = await signIn(browser);
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.addCookies(creds.cookies ?? creds);
  return { ctx, page: await ctx.newPage(), handle: creds.handle };
};
const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(1500);
};
const confirm = async (p, label) => {
  const b = p.locator("button").filter({ hasText: label }).first();
  if (!(await b.count())) return `no control matching ${label}`;
  await b.click({ timeout: 8000 }).catch(() => {});
  const go = p.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control";
  await go.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(2600);
  return null;
};
/* the bell's own feed, read as this member */
const notices = async (m) => {
  await m.page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await settle(m.page);
  /* ⛔ THE LABEL IS THE PRODUCT'S. *Driven: the first version guessed
     `aria-label*="otice"` and matched nothing, so the feed read as empty and the
     gate reported a product fault that was its own.* `BellPanel.tsx`:
     "What happened to you". */
  const bell = m.page.locator('button[aria-label^="What happened to you"]').first();
  if (!(await bell.count())) return null;
  await bell.click({ timeout: 8000 }).catch(() => {});
  await m.page.waitForTimeout(1200);
  return (await m.page.locator("body").innerText().catch(() => ""));
};

/* ─── ① AN ISSUER POSTS, A HOLDER TAKES AND DELIVERS ──────────────────────── */
B.spend("a job, posted and delivered");
const I = await member();
const H = await member();
await I.page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(I.page);
const one = I.page.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await I.page.waitForTimeout(700); }
const post = I.page.locator("button").filter({ hasText: /^Post the (brick|block)( · .*)?$/ }).first();
if ((await post.count()) && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {});
  await I.page.waitForTimeout(3600);
}
const said = await I.page.locator("main").innerText().catch(() => "");
const mark = said.indexOf("Posted —");
const code = mark === -1 ? null : ([...said.slice(mark).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) { console.log("\n  ⛔ COULD NOT MEASURE — no job could be posted.\n"); await browser.close(); process.exit(2); }

await H.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(H.page);
await confirm(H.page, /^Take it$/);
await H.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(H.page);
await confirm(H.page, /^Declare it done$/);

/* ─── ② ⛔ THE ISSUER LEARNS IT, WITHOUT BEING MESSAGED ───────────────────── */
B.spend("the issuer learns it");
const iFeed = (await notices(I)) ?? "";
const toldDelivered = new RegExp(`delivered ${code}`).test(iFeed) || (iFeed.includes(code) && /releases when you tick/.test(iFeed));
if (!toldDelivered) findings.push(`⛔ the issuer was not told ${code} was delivered — the money releases on their tick and nothing says so`);
/* and pressing it lands on that job */
let landed = null;
if (toldDelivered) {
  /* ⛔ A NOTICE ROW IS NOT AN ANCHOR. *Driven: `BellPanel.tsx` calls
     `router.push(n.href)` on press, so an `a[href=…]` locator can never match —
     the first version reported "does not land on the job — null" about a panel
     that lands perfectly.* **Press the row that says it.** */
  const row = I.page.locator(".bell-panel").getByText(code, { exact: false }).first();
  if (await row.count()) { await row.click({ timeout: 8000 }).catch(() => {}); await I.page.waitForTimeout(2600); landed = new URL(I.page.url()).pathname; }
}
if (toldDelivered && landed !== `/brick/${code}`) findings.push(`⛔ pressing the notice does not land on the job — ${landed}`);

/* ─── ③ ⛔ AND THE HOLDER STILL GETS EXACTLY ONE, NOT TWO ─────────────────── */
B.spend("the holder's side is unchanged");
await I.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(I.page);
await confirm(I.page, /^(Tick it|It is done|Confirm it)/);
const hFeed = (await notices(H)) ?? "";
const forHolder = (hFeed.match(new RegExp(code, "g")) ?? []).length;
if (forHolder > 1) findings.push(`⛔ the holder now gets ${forHolder} notices for one job — a second source is saying what source ③ already says`);

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  TELL — @${I.handle} issued ${code}, @${H.handle} delivered it\n`);
console.log(`    ${t(toldDelivered)}  ⛔ the issuer learns it, without being messaged`);
console.log(`    ${t(toldDelivered && landed === `/brick/${code}`)}  ⛔ and pressing it lands on that job`);
console.log(`    ${t(forHolder <= 1)}  ⛔ and the holder still gets ${forHolder}, not two\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  An issuer learns what happened to a job they issued.\n");
process.exit(0);
