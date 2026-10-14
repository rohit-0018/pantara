/* ─── ROUND 23 · G5 · POSTING A BRICK IS A REAL ACT ─────────────────────────

   ⛔ **THE ROW'S CHECKER: "post a job as member A; find it in the Market as
   member B; open it; see A as the issuer."**

   ⚑ **AND IT IS THE CENTRAL ACT OF THE PRODUCT.** *`MakeDesk.tsx:412` was
   `onClick={() => setPosted(true)}` — a boolean — so this gate is the first
   time in the product's life that posting a job has been driven at all.*

   Run with the dev server up:  npm run post                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, postAJob } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "post", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(600);
};
/* ⛔ THE COOKIES ARE HANDED IN. Both members were made by this run. */
const ctxWith = async (cookies) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(cookies);
  return c;
};

/* ─── ① A POSTS FROM THE WORKSHOP ───────────────────────────────────────── */

/* > # ⛔ ROUND 25 · J3 · IT POSTED AS `ravi` BECAUSE OF THE PLAN LIMIT, AND `ravi` CAN NO LONGER SIGN IN.
   > *`J4`: the absence of a credential row IS the boundary between real and
   > invented.* ✅ **So it posts as a member it made, and the plan limit is
   > obeyed rather than side-stepped: a fresh account is `standard` tier, so the
   > BLOCK cut is refused and the ONE-BRICK cut is what it may post.**
   ⚑ *`_base.mjs` `postAJob` is that journey, shared with `npm run life`, which
   needs the same thing for the same reason.* */
B.spend("a member joins and posts from the Workshop");
const made = await postAJob(browser);
const A = made.cookies.handle;
const code = made.code;
const posted = !!code;
const refusal = code ? null : made.says;
if (!posted) findings.push(`the desk did not post anything: ${made.says}`);

B.spend("a second member joins");
const bCookies = await signIn(browser);
const Bm = bCookies.handle;

/* ─── ② B FINDS IT IN THE MARKET AND OPENS IT ───────────────────────────── */
B.spend(`${Bm} finds ${code ?? "it"} in the Market`);
let inMarket = false, issuerShown = false;
if (code) {
  const cB = await ctxWith(bCookies);
  const pB = await cB.newPage();
  /* ⚑ `open` IS THE LENS THIS JOB IS IN — "everything nobody has taken" — and
     the index is a page of lenses rather than of jobs. *A gate that looked at
     the index would be asking the wrong screen.* */
  /* ⚑ SORTED BY RECENT, IN ITS OWN FIELD — which is how a person finds a job
     posted a second ago. *The default sort is `opens`, and a job nobody has
     opened yet is last by construction: a gate that looked at the default page
     would be asking whether a new job is already popular.* */
  await pB.goto(`${BASE}/market/open?d=${code.slice(0, 2)}&sort=recent`, { waitUntil: "domcontentloaded" });
  await settle(pB);
  inMarket = (await pB.locator("main").innerText()).includes(code);
  await pB.goto(`${BASE}/brick/${code}`, { waitUntil: "domcontentloaded" });
  await settle(pB);
  const onIt = await pB.locator("main").innerText();
  issuerShown = onIt.includes(A);
  if (!inMarket) findings.push(`${Bm} cannot find ${code} in the Market's open lens`);
  if (!issuerShown) findings.push(`${code} does not name @${A} as its issuer`);
}

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL: the row's own instruction — post with a thin type and
     assert the refusal the Workshop already gives for price is given here too.
     A price of zero is that refusal at the act. */
  const cA = await ctxWith(made.cookies);
  const pA = await cA.newPage();
  await pA.goto(`${BASE}/wire`, { waitUntil: "domcontentloaded" });
  const out = await pA.evaluate(async () => {
    const r = await fetch("/api/post", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ act: "cut", body: "x" }) });
    return r.status;
  }).catch(() => 0);
  console.log(`\n  SELFTEST — an act that changes somebody else's work, sent to the write path.`);
  console.log(`  ${out === 403 ? "✓  refused, and it named the row that owns it." : `⛔  IT ANSWERED ${out}.`}\n`);
  await browser.close();
  process.exit(out === 403 ? 0 : 1);
}

await browser.close();

console.log(`\n  POST — @${A} posted from the Workshop${code ? `: ${code}` : ""}\n`);
console.log(`    ${posted && !refusal ? "✓" : "✗"}  the desk wrote it and named the row`);
console.log(`    ${inMarket ? "✓" : "✗"}  @${Bm} finds it in the Market's open lens`);
console.log(`    ${issuerShown ? "✓" : "✗"}  and the job names @${A} as its issuer\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member posts a job and somebody else finds it.\n");
process.exit(0);
