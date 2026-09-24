/* ─── ROUND 30 · M5 · PRIVATE THINGS ARE PRIVATE ────────────────────────────

   ⛔ **THE ROW'S CHECKER: "driven by replaying each request twice and by
   requesting another member's job."**

   > # ⛔ **WHAT IT WAS BUILT FOR, DRIVEN BEFORE IT WAS FIXED.**
   > *`curl -H 'cookie: pantara.session=made-up-value-nobody-issued'
   > '…/api/settled?job=SC-0220'` answered **200**. The middleware checks that a
   > cookie EXISTS and not that it names a row — deliberately, it runs on the
   > edge and the spine reads `node:fs` — and this route never ran the other
   > half.* **The route's own header said "AND IT IS NOT PUBLIC. The middleware
   > turns a request with no session round": every word true, and not the claim
   > that mattered.**
   > ⚑ **ROUND FIFTEEN, EXACTLY: a stale CLAIM is found by driving, a stale
   > REFUSAL is found by nothing, because everything about it reads as rigour.**

   ⛔ **AND THE SECOND HALF IS THE PAYOUT.** *It took the amount from the browser
   and wrote it. A server action is an HTTP endpoint.* **The fix is not a check —
   the parameter is gone — so this drives what a member can still reach: two
   presses, and what the second one writes.**

   ⚑ *It joins real accounts through the real door. Round 25: a gate that signs
   in as a character is asserting facts about scenery.*

     npm run private                                                        */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 420, label: "private", every: 20 });
const browser = await chromium.launch();
const findings = [];
let _n = 0;

const join = async (ctx) => {
  const h = `priv${Date.now().toString(36)}${_n++}`;
  const r = await ctx.request.post(`${BASE}/api/join`, {
    headers: { "x-forwarded-for": `10.88.${_n}.${Math.floor(Math.random() * 250)}` },
    data: { handle: h, email: `${h}@pantara.test`, password: "a gate drives the product",
            kind: "person", picked: ["SC"], capital: "none",
            consent: { record: "public", card: "private", contact: "members" } },
  });
  return r.status() === 200 ? h : null;
};

/* ─── ① ⛔ A FORGED COOKIE READS NOTHING ──────────────────────────────────── */
B.spend("a forged cookie");
const bare = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await bare.addCookies([{ name: "pantara.session", value: "made-up-value-nobody-issued", url: BASE }]);
const forged = await bare.request.get(`${BASE}/api/settled?job=SC-0220`);
const forgedStatus = forged.status();
const forgedBody = await forged.json().catch(() => ({}));
const forgedLeaks = Array.isArray(forgedBody.rows) || Array.isArray(forgedBody.said);
if (forgedStatus === 200) findings.push(`⛔ a forged cookie reads the settlement endpoint — HTTP 200`);
if (forgedLeaks) findings.push(`⛔ a forged cookie is handed settlement rows and stated resolutions`);
await bare.close();

/* ─── ② ⛔ A REAL MEMBER WHO IS NOT A PARTY READS NOTHING ─────────────────── */
B.spend("a real member, not a party");
const outsider = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const oh = await join(outsider);
if (!oh) { console.log("\n  ⛔ COULD NOT MEASURE — the door refused the join.\n"); await browser.close(); process.exit(2); }
const stranger = await outsider.request.get(`${BASE}/api/settled?job=SC-0220`);
const strangerStatus = stranger.status();
const strangerBody = await stranger.json().catch(() => ({}));
const strangerLeaks = Array.isArray(strangerBody.rows) || Array.isArray(strangerBody.said);
if (strangerStatus === 200) findings.push(`⛔ a signed-in member who is not a party to \`SC-0220\` reads its settlement — HTTP 200`);
if (strangerLeaks) findings.push("⛔ a member with no relationship to the work is handed both parties' stated resolutions");

/* ⚑ AND THE REFUSAL DOES NOT SAY WHICH JOB CODES ARE REAL. *A different answer
   for "not yours" and "no such job" is a smaller leak of the same kind.* */
const nonsense = await outsider.request.get(`${BASE}/api/settled?job=ZZ-9999`);
const sameShape = nonsense.status() === strangerStatus;
if (!sameShape) findings.push(`⛔ a job that does not exist answers ${nonsense.status()} and one that is not yours answers ${strangerStatus} — the difference tells a stranger which codes are real`);

/* ─── ③ ⛔ TWO PRESSES, ONE ROW ───────────────────────────────────────────
   *The row: "a second press within one outstanding window returns the request
   already recorded rather than writing another."* ⚑ **And the trap it names: a
   refusal DOES get a row, by a deliberate ruling, so what is asserted is that
   the SECOND press adds none.**

   ⛔ **IT BUILDS A MEMBER WHO IS ACTUALLY OWED SOMETHING, AND THE FIRST VERSION
   DID NOT.** *A fresh account is owed £0, so "Ask to be paid" never renders and
   the check printed ✓ on nothing happening — the blind-spot-wearing-a-tick
   fault this round has already found twice.* **So an issuer posts a job and a
   holder takes it and declares it done: delivered and not released is exactly
   what `/money` calls "Owed to you".** */
B.spend("building a member who is owed something");
const settle = async (pg) => {
  await pg.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await pg.waitForTimeout(1400);
};
const confirm = async (pg, label) => {
  const btn = pg.locator("button").filter({ hasText: label }).first();
  if (!(await btn.count())) return `no control matching ${label}`;
  await btn.click({ timeout: 8000 }).catch(() => {});
  const go = pg.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control on the panel";
  await go.click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(2600);
  return null;
};

const issuer = await signIn(browser);
const cI = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cI.addCookies(issuer.cookies ?? issuer);
const pI = await cI.newPage();
await pI.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pI);
const one = pI.locator("button").filter({ hasText: /^One brick/ }).first();
if (await one.count()) { await one.click({ timeout: 8000 }).catch(() => {}); await pI.waitForTimeout(700); }
const post = pI.locator("button").filter({ hasText: /^(Post the brick|Agree it · .*)$/ }).first();
if ((await post.count()) && !(await post.isDisabled().catch(() => true))) {
  await post.click({ timeout: 8000 }).catch(() => {});
  await pI.waitForTimeout(3600);
}
const said = await pI.locator("main").innerText().catch(() => "");
const mark = said.indexOf("Posted —");
const code = mark === -1 ? null : ([...said.slice(mark).matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1])[0] ?? null);

let before = null, after1 = null, after2 = null, secondSaid = null, owedNow = 0;
if (!code) {
  findings.push("⛔ COULD NOT DRIVE THE REPLAY — no job could be posted, so no member is owed anything");
} else {
  const holder = await signIn(browser);
  const cH = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await cH.addCookies(holder.cookies ?? holder);
  const pH = await cH.newPage();
  await pH.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
  await settle(pH);
  await confirm(pH, /^Take it$/);
  await pH.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
  await settle(pH);
  await confirm(pH, /^Declare it done$/);

  B.spend("pressing twice");
  await pH.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
  await settle(pH);
  /* ⛔ COUNT THE ROWS, NOT THE PROSE. *The first version split the page text on
     "Asked for" and got 0 → 0 → 0 — because every payout row today is a
     REFUSAL and reads "Not attempted". A gate reading a word that only one
     state uses is a gate describing itself.* `WhereYouArePaid` marks each row
     with `data-payout` for exactly this. */
  const asks = async () => pH.locator("[data-payout]").count();
  before = await asks();
  owedNow = Number(((await pH.locator("main").innerText().catch(() => "")).match(/Ask to be paid\s*£?([\d,]+)/) ?? [])[1]?.replace(/,/g, "") ?? 0);
  const ask = pH.locator("button").filter({ hasText: /Ask to be paid/ }).first();
  if (!(await ask.count())) {
    findings.push(`⛔ COULD NOT DRIVE THE REPLAY — the holder of a delivered job is offered no way to ask to be paid`);
  } else {
    await confirm(pH, /Ask to be paid/);
    await pH.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
    await settle(pH);
    after1 = await asks();
    const again = pH.locator("button").filter({ hasText: /Ask to be paid/ }).first();
    if (await again.count()) {
      await confirm(pH, /Ask to be paid/);
      await pH.waitForTimeout(1200);
      secondSaid = (await pH.locator("main").innerText().catch(() => "")).match(/(You asked for this already[^\n]*|You have already asked[^\n]*)/)?.[1] ?? null;
      await pH.goto(`${BASE}/money`, { waitUntil: "domcontentloaded" });
      await settle(pH);
      after2 = await asks();
    } else after2 = after1;
    if (after2 !== null && after1 !== null && after2 > after1)
      findings.push(`⛔ a second press wrote another payout row — ${before} → ${after1} → ${after2}`);
    if (after1 !== null && before !== null && after1 === before)
      findings.push("⛔ the FIRST press wrote no row — every ask writes one, including a refusal (migration 0018)");
  }
  await cH.close();
}
await cI.close();

/* ─── ④ ⛔ AND THE ACT NO LONGER TAKES A FIGURE AT ALL ────────────────────
   *The strongest form of "checked against the record": there is nothing to
   send. This asserts the shape rather than trusting the comment.* */
B.spend("the amount is not an input");
const { readFileSync } = await import("node:fs");
const src = readFileSync("src/server/acts/askToBePaid.ts", "utf8");
const takesNothing = /export async function askToBePaid\(\)\s*:/.test(src);
const readsRecord = src.includes("positionOf(who.handle)");
if (!takesNothing) findings.push("⛔ `askToBePaid` still takes an amount from its caller");
if (!readsRecord) findings.push("⛔ `askToBePaid` does not read what the record says is owed");

await outsider.close();
await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  PRIVATE — what a stranger can read, and what a second press writes\n`);
console.log(`    ${t(forgedStatus !== 200 && !forgedLeaks)}  ⛔ a forged cookie reads no settlement — HTTP ${forgedStatus}`);
console.log(`    ${t(strangerStatus !== 200 && !strangerLeaks)}  ⛔ a real member who is not a party reads none either — HTTP ${strangerStatus}`);
console.log(`    ${t(sameShape)}  ⚑ and "not yours" and "no such job" answer the same, so the refusal names no real codes`);
console.log(`    ${t(after1 !== null && after2 === after1 && after1 > before)}  ⛔ a member owed ${owedNow || "—"} presses twice and gets ONE row — ${before} → ${after1} → ${after2}`);
console.log(`       ${secondSaid ? `“${secondSaid.slice(0, 92)}”` : "⛔ the second press said nothing about the row already there"}`);
console.log(`    ${t(takesNothing && readsRecord)}  ⛔ the amount is not an input — the act reads \`positionOf\` itself\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A stranger reads nothing, and no act moves money on a figure the browser supplied.\n");
process.exit(0);
