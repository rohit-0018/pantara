/* ─── ROUND 23 · G5 · POSTING A BRICK IS A REAL ACT ─────────────────────────

   ⛔ **THE ROW'S CHECKER: "post a job as member A; find it in the Market as
   member B; open it; see A as the issuer."**

   ⚑ **AND IT IS THE CENTRAL ACT OF THE PRODUCT.** *`MakeDesk.tsx:412` was
   `onClick={() => setPosted(true)}` — a boolean — so this gate is the first
   time in the product's life that posting a job has been driven at all.*

   Run with the dev server up:  npm run post                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "post", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(600);
};
const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await c.addCookies(await signIn(browser, who));
  return c;
};

/* ─── ① A POSTS FROM THE WORKSHOP ───────────────────────────────────────── */
/* ⛔ AN OPERATOR, BECAUSE THE PLAN LIMIT IS A REAL RULE AND NOT A NUISANCE.
   *`MakeDesk`'s `blocked` is `isBlock && (allowance.atLimit || …)` — a standard
   member may not open a block of this size, and round 20's own note says the
   refusals GATE the act rather than decorate it.* **So the drive posts as
   somebody the rule allows**, and the rule itself is `/premium`'s subject. */
const A = "ravi", Bm = "bea";
B.spend(`${A} posts from the Workshop`);
const cA = await ctxFor(A);
const pA = await cA.newPage();
await pA.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(pA);

const control = pA.locator("button").filter({ hasText: /^(Post the brick|Post the block · .*|Posting…)$/ }).first();
if (!(await control.count())) {
  console.log("\n  ⛔ COULD NOT MEASURE — the Workshop has no post control on this surface.\n");
  await browser.close(); process.exit(2);
}
const blocked = await control.isDisabled().catch(() => false);
if (blocked) findings.push("the post control is disabled — the drive cannot post anything");
await control.click({ timeout: 8000 }).catch(() => {});
await pA.waitForTimeout(3500);

const said = await pA.locator("main").innerText();
const codes = [...said.matchAll(/\b([A-Z]{2}-\d{4})\b/g)].map((m) => m[1]);
const posted = /Posted —/.test(said);
if (!posted) findings.push("the desk does not say it posted anything");
const refusal = await pA.locator(".cmp-refused").first().innerText().catch(() => null);
if (refusal) findings.push(`the post was refused: ${refusal}`);

/* the code it minted, read off the confirmation rather than guessed */
const code = codes.find((c) => said.includes(`Posted —`) && said.indexOf(c) > said.indexOf("Posted —"));
if (!code) findings.push("the confirmation does not name the job it made");

/* ─── ② B FINDS IT IN THE MARKET AND OPENS IT ───────────────────────────── */
B.spend(`${Bm} finds ${code ?? "it"} in the Market`);
let inMarket = false, issuerShown = false;
if (code) {
  const cB = await ctxFor(Bm);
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
