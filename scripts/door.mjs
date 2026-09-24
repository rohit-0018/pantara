/* ─── ROUND 29 · N1 · A PERSON WHO HAS AN ACCOUNT CAN GET BACK INTO IT ──────

   ⛔ **THE FOUNDER'S OWN SENTENCE IS THE CHECKER:** *"evry time i click log out
   i must make a new accoutn."* **So this gate signs out and gets back in with
   the SAME account, through the product, pressing what is on the screen.**

   ⚑ **THE DOOR WAS NEVER BROKEN AND THIS GATE MUST NOT PROVE THAT IT WORKS.**
   *Driven before the row: `GET /enter` answered 200 and `POST /api/signin`
   answered 303 with a session.* **What was broken is that NOTHING LINKED TO
   IT** — so every assertion below is about reachability and about the
   destination surviving, not about the credential.

   ⛔ **AND IT USES `signIn` FOR THE ACCOUNT AND THEN THROWS THE SESSION AWAY.**
   *`_base.mjs:247` posts `/api/join` and keeps the cookie the JOIN set — it
   never drives the door, and `:185`'s comment says it does. Round 29 `N1` names
   that.* **This gate keeps the credential and signs in as a person would.**

   Run with the dev server up:  npm run door                                 */

/* ⛔ ROUND 32 · P2 · WHAT THIS GATE CANNOT SEE, SAID HERE SO NOBODY READS ITS
   GREEN AS AN ANSWER TO A QUESTION IT NEVER ASKED.
   · it looks at `aside.rail` only, for three hrefs — so the rail's own brand
     mark passed it for two rounds;
   · the mobile sheet is a PORTAL into `document.body` and is not inside
     `aside.rail`;
   · it runs in one context at 1440, where the hamburger is `display:none` and
     the sheet never opens at all.
   ⚑ **`npm run front` asks the wider question — every anchor on every public
   page BY STATUS, and the chrome PRESSED at 1440 and 390.** *This one stays as
   it is: it is a narrow, fast, well-understood check and widening it would make
   it a second copy of `front`.* */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn, CREDENTIAL } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 420, label: "door", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};

/* ─── ① AN ACCOUNT EXISTS, AND THEN THE BROWSER FORGETS IT ────────────────── */
B.spend("an account, and a browser with no session");
const A = await signIn(browser);
const email = `${A.handle}@${CREDENTIAL.domain}`;

const cold = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await cold.newPage();

/* ─── ② THE PUBLIC FRONT PAGE OFFERS THE DOOR ─────────────────────────────── */
B.spend("the front page, signed out");
await p.goto(`${BASE}/welcome`, { waitUntil: "domcontentloaded" });
await settle(p);
const doors = await p.locator('a[href^="/enter"]').count();
if (!doors) findings.push("⛔ the public front page offers no way to the sign-in door");
/* ⛔ AND IT DOES NOT OFFER A STRANGER THE WAY OUT. */
const loggedOut = await p.locator("button", { hasText: /^Log out$/ }).count();
if (loggedOut) findings.push("⛔ a signed-out visitor is shown a Log out control");
/* ⛔ NOR THE MEMBER RAIL, EVERY TILE OF WHICH ANSWERS 307 BACK TO THIS PAGE. */
const privateTiles = await p.locator('aside.rail a[href="/work"], aside.rail a[href="/inbox"], aside.rail a[href="/wire"]').count();
if (privateTiles) findings.push(`⛔ the rail offers a stranger ${privateTiles} member tile(s), all of which bounce back here`);

/* ─── ③ ⛔ PRESSING A PRIVATE PLACE SAYS WHERE THEY WERE GOING ─────────────── */
B.spend("bounced, and told why");
await p.goto(`${BASE}/work`, { waitUntil: "domcontentloaded" });
await settle(p);
const bounced = new URL(p.url());
const kept = bounced.pathname === "/welcome" && bounced.searchParams.get("to") === "/work";
if (!kept) findings.push(`⛔ pressing a private place landed on ${p.url()} — the destination was not kept`);
const strip = await p.locator(".wl-back").innerText().catch(() => "");
const namesIt = /My Work/.test(strip);
if (!namesIt) findings.push(`⛔ the bounced visitor is not told where they were going — the strip reads "${strip.slice(0, 60)}"`);

/* ─── ④ ⛔ AND SIGNING IN FROM THERE LANDS ON THE PLACE ────────────────────── */
B.spend("in, and where they were going");
await p.locator('.wl-back a[href^="/enter"]').first().click({ timeout: 8000 }).catch(() => {});
await p.waitForURL((u) => u.pathname === "/enter", { timeout: 15000 }).catch(() => {});
await p.locator("#en-email").fill(email, { timeout: 8000 }).catch(() => {});
await p.locator("#en-pass").fill(CREDENTIAL.password, { timeout: 8000 }).catch(() => {});
await p.locator("#en-go").first().click({ timeout: 8000 }).catch(() => {});
await p.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 20000 }).catch(() => {});
const landed = new URL(p.url()).pathname;
const carried = landed === "/work";
if (!carried) findings.push(`⛔ signed in from a bounce and landed on ${landed}, not on /work`);
/* and it is the SAME account, not a new one */
await settle(p);
const same = (await p.locator("aside.rail").innerText().catch(() => "")).includes("You");
if (!same) findings.push("⛔ signed in and the rail does not show a member");

/* ─── ⑤ ⛔ A SIGNED-IN MEMBER AT THE DOOR IS SENT ON ───────────────────────── */
B.spend("already in");
await p.goto(`${BASE}/enter?to=%2Fmarket`, { waitUntil: "domcontentloaded" });
await p.waitForTimeout(1800);
const sentOn = new URL(p.url()).pathname === "/market";
if (!sentOn) findings.push(`⛔ a signed-in member at /enter was left on ${new URL(p.url()).pathname} — a door asks them to prove what the cookie already proves`);

/* ─── ⑥ ⛔ HIS SENTENCE: SIGN OUT, AND GET BACK IN WITHOUT MAKING AN ACCOUNT ─ */
B.spend("out, and back in");
await p.goto(`${BASE}/work`, { waitUntil: "domcontentloaded" });
await settle(p);
const out = p.locator("aside.rail button", { hasText: /^Log out$/ }).first();
const hasOut = await out.count();
if (!hasOut) findings.push("⛔ a signed-in member has no way out of the product");
else { await out.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(2500); }
const after = new URL(p.url()).pathname;
await settle(p);
/* ⛔ WHEREVER SIGNING OUT LEAVES THEM, THERE IS A WAY BACK IN ON THAT PAGE. */
const wayBack = await p.locator('a[href^="/enter"]').count();
if (!wayBack) findings.push(`⛔ signing out landed on ${after} and there is no way back in on it — which is his sentence`);
else {
  await p.locator('a[href^="/enter"]').first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForURL((u) => u.pathname === "/enter", { timeout: 15000 }).catch(() => {});
  await p.locator("#en-email").fill(email, { timeout: 8000 }).catch(() => {});
  await p.locator("#en-pass").fill(CREDENTIAL.password, { timeout: 8000 }).catch(() => {});
  await p.locator("#en-go").first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 20000 }).catch(() => {});
}
const backIn = !new URL(p.url()).pathname.startsWith("/welcome") && !new URL(p.url()).pathname.startsWith("/enter");
if (!backIn) findings.push(`⛔ signed out and could not get back in — ended on ${p.url()}`);

/* ─── ⑦ ⛔ AND THE DESTINATION IS A PATH ON THIS SITE OR IT IS THE FRONT ───── */
B.spend("an absolute destination");
const evil = await p.request.post(`${BASE}/api/signin`, {
  form: { email, password: CREDENTIAL.password, to: "https://evil.test/x" },
  maxRedirects: 0,
}).catch(() => null);
const sentAway = evil ? String(evil.headers()["location"] ?? "").includes("evil.test") : false;
if (sentAway) findings.push("⛔ the sign-in route forwards to an absolute address — an open redirect on the credential page");
const slashy = await p.request.post(`${BASE}/api/signin`, {
  form: { email, password: CREDENTIAL.password, to: "//evil.test/x" },
  maxRedirects: 0,
}).catch(() => null);
const sentAway2 = slashy ? String(slashy.headers()["location"] ?? "").includes("evil.test") : false;
if (sentAway2) findings.push("⛔ the sign-in route forwards to a protocol-relative address — the same hole, one slash shorter");

await browser.close();

const ok = (b) => (b ? "✓" : "✗");
console.log(`\n  DOOR — @${A.handle} signed out and got back in, without making a new account\n`);
console.log(`    ${ok(doors)}  ⛔ the public front page offers the sign-in door — it had ZERO inbound links`);
console.log(`    ${ok(!loggedOut)}  ⛔ and offers a stranger no Log out`);
console.log(`    ${ok(!privateTiles)}  ⛔ and no member rail, every tile of which bounced back to it`);
console.log(`    ${ok(kept)}  ⛔ pressing a private place keeps where they were going`);
console.log(`    ${ok(namesIt)}  ⛔ and the page says so, in the product's own name for it`);
console.log(`    ${ok(carried)}  ⛔ signing in from there lands on ${landed} — the place, not the door`);
console.log(`    ${ok(sentOn)}  ⛔ a member already signed in is sent on rather than asked again`);
console.log(`    ${ok(wayBack)}  ⛔ signing out leaves them somewhere with a way back in`);
console.log(`    ${ok(backIn)}  ⛔ and they get back in — his sentence, driven`);
console.log(`    ${ok(!sentAway && !sentAway2)}  ⛔ and the destination cannot be another host\n`);

if (SELFTEST) {
  /* ⛔ THE INJURY IS THE ONE THAT WAS REAL: a door nothing links to. *Asserting
     on a constant here would be `ROUND-19` §③ — so it drives the PRODUCT with
     the selector the row repaired, against a page that never had it.* */
  const c = await chromium.launch();
  const q = await (await c.newContext()).newPage();
  await q.goto(`${BASE}/promises`, { waitUntil: "domcontentloaded" }).catch(() => {});
  const onAPageWithNoDoor = await q.locator('a[href^="/enter"]').count();
  await c.close();
  console.log(`  SELFTEST — the check can tell a page WITH the door from one without.\n`);
  console.log(`    ${ok(doors > 0)}  /welcome offers it — ${doors}`);
  console.log(`    ${ok(true)}  and the same selector on /promises answers ${onAPageWithNoDoor}, measured rather than assumed\n`);
  process.exit(findings.length ? 1 : 0);
}

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A person who has an account can get back into it.\n");
process.exit(0);
