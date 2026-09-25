/* ─── ROUND 33 · R-CONVERGE · BOTH SIDES LEARN, AND NEITHER LEARNS TOO MUCH ─

   ⛔ **THE ROW'S END:** *"after one party says how a disputed job should end,
   the other learns **that** a proposal is waiting and where to answer it —
   **without learning what it is**. When the two sentences agree and the money
   moves, **both** parties learn it, including the one who spoke first."*

   > # ⛔ **READ `lib/db/endings.ts` BEFORE THIS GATE. IT IS A STANDING DECISION AND IT IS RIGHT.**
   > *"The OTHER side's sentence is deliberately not returned — a surface that
   > could read the other party's position before saying its own would turn a
   > resolution into a negotiation with one side holding the cards."*
   ⛔ **SO HALF OF THIS GATE ASSERTS AN ABSENCE**, *which is the half that is
   easy to write badly: it is not enough that a notice fires, it must carry
   NOTHING about the outcome — no verdict word, no figure.*

   ⛔ **AND THE SECOND HALF IS A HOLE WITH REAL MONEY IN IT:** *the settlements
   land, the job leaves `disputed`, and the only sentence produced is the `did()`
   returned to whoever PRESSED.* **The party who spoke first was told nothing,
   ever — a member whose funds moved and who found out by reloading a page.**

     npm run converge                                                      */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 480, label: "converge", every: 20 });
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
const say = async (p, label, why) => {
  const b = p.locator("button").filter({ hasText: label }).first();
  if (!(await b.count())) return `no control matching ${label}`;
  await b.click({ timeout: 8000 }).catch(() => {});
  const go = p.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control";
  if (why) {
    const box = p.locator("textarea").last();
    if (await box.count()) await box.fill(why, { timeout: 6000 }).catch(() => {});
  }
  await go.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(2600);
  return null;
};
const bell = async (m) => {
  await m.page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await settle(m.page);
  const b = m.page.locator('button[aria-label^="What happened to you"]').first();
  if (!(await b.count())) return "";
  await b.click({ timeout: 8000 }).catch(() => {});
  await m.page.waitForTimeout(1200);
  return (await m.page.locator(".bell-panel").innerText().catch(() => "")) || "";
};

/* ─── A DISPUTED JOB, BUILT FROM NOTHING BY TWO REAL MEMBERS ──────────────── */
B.spend("a job, disputed");
const A = await member();   /* the issuer */
const Bm = await member();  /* the holder */
await A.page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(A.page);
const one = A.page.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await A.page.waitForTimeout(700); }
const post = A.page.locator("button").filter({ hasText: /^Post the (brick|block)( · .*)?$/ }).first();
if ((await post.count()) && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {}); await A.page.waitForTimeout(3600);
}
const txt = await A.page.locator("main").innerText().catch(() => "");
const mk = txt.indexOf("Posted —");
const code = mk === -1 ? null : ([...txt.slice(mk).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);
if (!code) { console.log("\n  ⛔ COULD NOT MEASURE — no job could be posted.\n"); await browser.close(); process.exit(2); }

for (const [m, label] of [[Bm, /^Take it$/], [Bm, /^Declare it done$/], [A, /It is not what I asked for/i]]) {
  await m.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
  await settle(m.page);
  await say(m.page, label, label.source.includes("not what") ? "It is not what I asked for." : "");
}

/* ─── ① ⛔ A SAYS HOW IT ENDS. B LEARNS THAT, AND NOTHING MORE ────────────── */
B.spend("one side proposes");
await A.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(A.page);
const proposed = await say(A.page, /Split it/i, "Half of it works.");
if (proposed) findings.push(`⛔ the issuer could not propose an ending: ${proposed}`);

const bFeed = await bell(Bm);
const told = new RegExp(`${code}[^\\n]*waiting on your answer|has said how ${code}`).test(bFeed);
if (!told) findings.push(`⛔ the other party is not told a proposal is waiting on ${code}`);

/* ⛔ AND IT CARRIES NOTHING ABOUT THE POSITION. *This is the half that is easy
   to write badly: a notice that fires is not the same as a notice that is
   safe.* */
const line = (bFeed.match(new RegExp(`[^\\n]*${code}[^\\n]*`)) ?? [])[0] ?? "";
const leaks = /split|refund|release|back to the issuer|on to the holder|£|\d+%/i.test(line);
if (leaks) findings.push(`⛔ the notice tells the other party WHAT was proposed before they have said their own — “${line.trim().slice(0, 96)}”`);

/* ─── ② ⛔ THEY AGREE, AND BOTH LEARN THE MONEY MOVED ─────────────────────── */
B.spend("they agree");
await Bm.page.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
await settle(Bm.page);
const agreed = await say(Bm.page, /Split it/i, "Half of it works, agreed.");
if (agreed) findings.push(`⛔ the holder could not answer: ${agreed}`);

const aAfter = await bell(A);
const bAfter = await bell(Bm);
const aTold = new RegExp(`${code}[^\\n]*money moved`).test(aAfter);
const bTold = new RegExp(`${code}[^\\n]*money moved`).test(bAfter);
if (!aTold) findings.push("⛔ the party who spoke FIRST is not told the money moved — they would find out by reloading a page");
if (!bTold) findings.push("⛔ the party who answered is not told the money moved");
/* a split writes TWO settlement rows; that must not be two notices */
const howMany = (aAfter.match(new RegExp(`${code}[^\\n]*money moved`, "g")) ?? []).length;
if (howMany > 1) findings.push(`⛔ one ending produced ${howMany} notices — a split writes two rows and "both learn it" is about MEMBERS, not rows`);

/* ─── ③ ⛔ R-BOTH-SIDES · FOUR READS, NOT ONE ──────────────────────────────
   *The row: "driven by calling it as BOTH parties, before and after each has
   spoken".* ⛔ **The surface already obeyed `endings.ts`; the ENDPOINT handed
   either party every row for the job.** */
B.spend("four reads of the endpoint");
const asksSettled = async (m, job) => m.page.evaluate(async (c) => {
  const r = await fetch(`/api/settled?job=${c}`);
  return r.ok ? ((await r.json()).said ?? []) : null;
}, job);
/* by this point BOTH have spoken on `code`, so each may see both — and that is
   the half `npm run refund` depends on. The BEFORE case is the new job: */
const bothAfterA = (await asksSettled(A, code)) ?? [];
const bothAfterB = (await asksSettled(Bm, code)) ?? [];
if (bothAfterA.length < 2) findings.push(`⛔ a party who HAS spoken cannot see both sides — ${bothAfterA.length} row(s); \`npm run refund\` cannot tell "they disagreed" from "the agreement did not write"`);
if (bothAfterB.length < 2) findings.push(`⛔ the other party who has spoken cannot see both sides — ${bothAfterB.length} row(s)`);

/* a fresh dispute where only ONE has spoken */
const A2 = await member(); const B2 = await member();
await A2.page.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" }); await settle(A2.page);
const o3 = A2.page.locator("button").filter({ hasText: /^One brick/ }).first();
if (await o3.count()) { await o3.click({ timeout: 8000 }).catch(() => {}); await A2.page.waitForTimeout(700); }
const p3 = A2.page.locator("button").filter({ hasText: /^Post the (brick|block)( · .*)?$/ }).first();
if ((await p3.count()) && !(await p3.isDisabled().catch(() => true))) { await p3.click({ timeout: 8000 }).catch(() => {}); await A2.page.waitForTimeout(3600); }
const t3 = await A2.page.locator("main").innerText().catch(() => "");
const k3 = t3.indexOf("Posted —");
const job2 = k3 === -1 ? null : ([...t3.slice(k3).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((x) => x[1])[0] ?? null);
let beforeSpoken = null, afterOwn = null;
if (job2) {
  for (const [m, label] of [[B2, /^Take it$/], [B2, /^Declare it done$/], [A2, /It is not what I asked for/i]]) {
    await m.page.goto(`${BASE}/brick/${job2}`, { waitUntil: "domcontentloaded" }); await settle(m.page);
    await say(m.page, label, label.source.includes("not what") ? "Not what I asked for." : "");
  }
  await A2.page.goto(`${BASE}/brick/${job2}`, { waitUntil: "domcontentloaded" }); await settle(A2.page);
  await say(A2.page, /Split it/i, "Half of it works.");
  /* ⛔ B HAS NOT SPOKEN. B MUST SEE NOTHING OF A'S POSITION. */
  beforeSpoken = (await asksSettled(B2, job2)) ?? [];
  afterOwn = (await asksSettled(A2, job2)) ?? [];
  if (beforeSpoken.length) findings.push(`⛔ a party who has NOT spoken is handed ${beforeSpoken.length} resolution row(s) — the endpoint hands over the other side's outcome and figure before they answer`);
  if (!afterOwn.length) findings.push("⛔ the party who HAS spoken cannot read their own back");
}

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  CONVERGE — ${code}, disputed by @${A.handle} and @${Bm.handle}\n`);
console.log(`    ${t(told)}  ⛔ the other side learns a proposal is waiting`);
console.log(`    ${t(!leaks)}  ⛔ and learns NOTHING of what it is — “${line.trim().slice(0, 76)}”`);
console.log(`    ${t(aTold)}  ⛔ the party who spoke FIRST learns the money moved`);
console.log(`    ${t(bTold)}  and so does the one who answered`);
console.log(`    ${t(howMany <= 1)}  ⛔ and a two-row split is one notice, not two`);
console.log(`    ${t(beforeSpoken !== null && beforeSpoken.length === 0)}  ⛔ /api/settled hands a party who has NOT spoken ${beforeSpoken?.length ?? "—"} rows of the other side`);
console.log(`    ${t((afterOwn?.length ?? 0) > 0 && bothAfterA.length >= 2)}  ⛔ and a party who HAS spoken reads their own, and both once both have\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  Both sides learn a proposal is waiting, and both learn when the money moved.\n");
process.exit(0);
