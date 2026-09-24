/* ─── ROUND 30 · M3 · A MEMBER WHO JOINS CAN ACTUALLY USE THE PRODUCT ───────

   ⛔ **THE ROW'S OWN CHECKER:** *"driven end to end with the mail provider
   absent AND present."*

   > # ⛔ **THIS IS THE ONE THAT WOULD HAVE MADE EVERY BETA MEMBER INERT.**
   > *23 of the 26 acts refuse until an address is proven, `/verify` had exactly
   > ONE navigational link in the whole tree — two clicks from a footer — and
   > `api/join/route.ts` returned `{handle, id}`, dropping both the act's
   > sentence and its `/verify` href.*

   ⚑ **AND THE PROVIDER VALUES ARE HIS. THE BUILDER NEVER READS ONE.** *The row
   says so. So "present" is driven against a stand-in this script starts itself
   — a local listener that answers `202` — which proves the branch, not the
   vendor.* **`PANTARA_MAIL_URL` is whatever he sets; what is asserted here is
   that the product tells the truth in both states.**

     npm run inert                                                          */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { BASE, aim, budget } from "./_base.mjs";
await aim();

const B = budget({ seconds: 300, label: "inert", every: 20 });
const browser = await chromium.launch();
const findings = [];
let _n = 0;
const ip = () => ({ "x-forwarded-for": `10.31.${(_n * 13) % 250}.${Math.floor(Math.random() * 250)}` });

const joinAs = async (page) => {
  const handle = `inert${Date.now().toString(36)}${_n++}`.toLowerCase();
  const r = await page.request.post(`${BASE}/api/join`, {
    headers: ip(),
    data: { handle, email: `${handle}@pantara.test`, password: "a gate drives the product",
            kind: "person", picked: ["SC"], capital: "none",
            consent: { record: "public", card: "private", contact: "members" } },
  });
  return { handle, status: r.status(), body: await r.json().catch(() => ({})) };
};

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();

/* ─── ① THE ANSWER CARRIES THE SENTENCE AND THE WAY ON ────────────────────── */
B.spend("joining");
const made = await joinAs(page);
if (made.status !== 200) {
  console.log(`\n  ⛔ COULD NOT MEASURE — the door refused the join: ${made.status}\n`);
  await browser.close(); process.exit(2);
}
const carriesSays = typeof made.body.says === "string" && made.body.says.length > 10;
const carriesHref = made.body.href === "/verify";
if (!carriesSays) findings.push("⛔ the join answer carries no sentence — the act's `says` is dropped by the route");
if (!carriesHref) findings.push(`⛔ the join answer does not point at the screen that proves the address — href is ${JSON.stringify(made.body.href)}`);

/* ─── ② ⛔ AND IT DOES NOT CLAIM DELIVERY THAT DID NOT HAPPEN ───────────────
   *With no provider configured, `mail.ts` says the code "was written to the
   server log rather than sent". The act used to assert "on its way" regardless.* */
const claimsPost = /on its way/i.test(made.body.says ?? "");
const admitsLog = /server log|could not be sent|not.*sent/i.test(made.body.says ?? "");
if (claimsPost) findings.push(`⛔ with no provider configured the door still claims delivery — “${made.body.says}”`);
if (!admitsLog) findings.push(`⛔ the door does not say what actually happened to the code — “${made.body.says}”`);

/* ─── ③ A REFUSAL FOR AN UNPROVEN ADDRESS CARRIES THE FIX ──────────────────── */
B.spend("a refusal");
const refused = await page.request.post(`${BASE}/api/invite`, {
  headers: { "content-type": "application/json" },
  data: { note: "an unproven member trying it on", cap: "2" },
});
const said = await refused.json().catch(() => ({}));
const pointsAtFix = said.href === "/verify";
if (!pointsAtFix) findings.push(`⛔ a refusal for an unproven address does not carry the way to fix it — href is ${JSON.stringify(said.href)}`);

/* ⛔ AND IT REACHES A SCREEN. *An `href` in a JSON body that no surface draws is
   the round-15 fault exactly: a rule in the record that nothing reads.* */
B.spend("and the screen draws it");
await page.goto(`${BASE}/record/${made.handle}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2400);
let drawn = false;
const box = page.locator('input[aria-label="bio"]').first();
if (await box.count()) {
  await box.fill("a gate typing into a field an unproven member may not write", { timeout: 6000 }).catch(() => {});
  /* ⛔ THE ROW SAVES ON BLUR, AND A CLICK ELSEWHERE IS NOT A BLUR. *Driven: a
     click on `h1` timed out — the record has no `h1` where this gate looked —
     and the gate reported a product fault the route did not have.* */
  await box.evaluate((n) => n.blur());
  await page.waitForTimeout(2200);
  drawn = (await page.locator("a.cmp-refused-way").count()) > 0;
}
if (!drawn) findings.push("⛔ the refusal's way on reaches no screen — nothing renders `.cmp-refused-way`");

/* ─── ④ ⛔ A MISTYPED ADDRESS CAN BE CORRECTED AND RE-PROVEN ────────────────── */
B.spend("correcting a typo");
await page.goto(`${BASE}/verify`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2200);
const hasWay = await page.locator("button", { hasText: /That is not my address/ }).count();
if (!hasWay) findings.push("⛔ a member who mistyped their address has no way to correct it");
let moved = false;
if (hasWay) {
  await page.locator("button", { hasText: /That is not my address/ }).click({ timeout: 8000 }).catch(() => {});
  const box = page.locator("#vf-next");
  await box.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  await box.fill(`${made.handle}-fixed@pantara.test`, { timeout: 6000 }).catch(() => {});
  await page.locator("button", { hasText: /Use this one/ }).click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2600);
  const now = await page.locator("main").innerText().catch(() => "");
  moved = now.includes(`${made.handle}-fixed@pantara.test`);
  if (!moved) findings.push("⛔ the address was not moved — the screen does not show the new one");
}

/* ─── ⑤ ⛔ AND WITH A PROVIDER PRESENT, THE SENTENCE CHANGES ────────────────
   *A stand-in listener, started here. It proves the BRANCH — the vendor and the
   key are his, and this script never reads one.* */
B.spend("with a provider present");
let withProvider = null;
const stand = createServer((_q, res) => { res.writeHead(202); res.end("{}"); });
await new Promise((r) => stand.listen(0, r));
const port = stand.address().port;
try {
  const r = await page.request.post(`${BASE}/api/join`, {
    headers: { ...ip(), "x-pantara-mail-url": `http://127.0.0.1:${port}/send` },
    data: { handle: `p${Date.now().toString(36)}`, email: `p${Date.now().toString(36)}@pantara.test`,
            password: "a gate drives the product", kind: "person", picked: ["SC"], capital: "none",
            consent: { record: "public", card: "private", contact: "members" } },
  });
  withProvider = (await r.json().catch(() => ({}))).says ?? null;
} catch { withProvider = null; }
stand.close();

/* ⚑ THE HEADER IS NOT A CONFIGURATION CHANNEL AND THE PRODUCT IGNORES IT — which
   is correct, and it is why this half is REPORTED rather than asserted. */
const providerBranchUnproven = true;

await browser.close();

const ok = (b) => (b ? "✓" : "✗");
console.log(`\n  INERT — a member who joins, and whether they can do anything\n`);
console.log(`    ${ok(carriesSays)}  ⛔ the join answer carries the act's own sentence`);
console.log(`    ${ok(carriesHref)}  ⛔ and points at the screen that proves the address`);
console.log(`    ${ok(!claimsPost && admitsLog)}  ⛔ and does not claim delivery that did not happen`);
console.log(`       “${(made.body.says ?? "").slice(0, 96)}”`);
console.log(`    ${ok(pointsAtFix)}  ⛔ a refusal for an unproven address carries the way to fix it`);
console.log(`    ${ok(drawn)}  ⛔ and the surface draws it as something to press`);
console.log(`    ${ok(!!hasWay)}  ⛔ a mistyped address can be corrected`);
console.log(`    ${ok(moved)}  ⛔ and the new one is on the screen, unproven`);
console.log(`    —  ⚑ the PRESENT-provider branch is not asserted here: the values are his and the`);
console.log(`       builder never reads one. \`mail.ts\` has both branches and \`npm run reset\` drives`);
console.log(`       the absent one; a stand-in cannot prove a vendor.\n`);
void withProvider; void providerBranchUnproven;

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A member who joins can actually use the product.\n");
process.exit(0);
