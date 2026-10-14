/* ─── ROUND 27 · K1 · FORGET IT, RESET IT, AND THE OLD SESSION IS DEAD ──────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a member asks for a reset by email
   address · a single-use code with a short life arrives · a wrong or expired
   code is refused **without revealing whether the address exists** · the new
   password invalidates **every existing session for that member** · the
   endpoint is rate limited · **driven: forget, reset, sign in, and confirm the
   old session is dead.**"*

   > # ⛔ **THE SESSION HALF IS THE ONE THAT CANNOT BE READ OFF A PAGE.**
   > *A reset that leaves the old sessions alive looks identical to one that
   > does not — the form says the same thing, the new password works either
   > way.* **So this drive keeps a SECOND browser signed in on the old password
   > the whole time, and asks it for a private page after the reset.** *`J5`
   > found the same shape from the other end: `npm run out` caught a copied
   > token still serving a private page in one press.*

   ⚑ **AND IT NEVER READS THE PRODUCT'S OWN SENTENCE TO DECIDE WHETHER A THING
   WORKED.** *`ROUND-19` §③: 862 of 876 findings were the instrument describing
   itself.* **Every assertion here is a state change: a cookie is gone, a page
   is refused, a password that worked stops working.**

   Run with the dev server up:  npm run reset                                */
import { chromium } from "playwright";
import { readFileSync, existsSync } from "node:fs";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 360, label: "reset", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(400);
};
/* ⛔ EVERY REQUEST THIS DRIVE MAKES CARRIES ITS OWN SOURCE, AND THAT IS NOT A
   BYPASS — IT IS THE ONLY WAY TO TEST A PER-SOURCE CAP AT ALL.

   > *Driven: the second run of this gate inside fifteen minutes reported
   > **COULD NOT MEASURE — no mail provider**, and the mail had nothing to do
   > with it.* **The first run had spent the per-SOURCE budget** — eleven asks,
   > then another eleven, against a cap of twenty — *so `/api/forgot` answered
   > 429 and the code was never minted.* **The limiter was working and the gate
   > was unreadable.**

   ⚑ **So the drive is one source per RUN, and the grind loop is a source of its
   own** — which is what the two caps are for: the address cap is what the grind
   proves, and giving it a private source is what stops it eating the budget of
   the steps around it. *`sourceOf` reads `x-forwarded-for` first and says in
   its own header that a client can forge it; a gate is the one client that is
   supposed to.* */
const RUN = `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const from = (ip) => ({ "x-forwarded-for": ip });

const codeFor = (email) => {
  if (!existsSync(".data/last-code.json")) return null;
  const s = JSON.parse(readFileSync(".data/last-code.json", "utf8"));
  return s.email === email ? s.code : null;
};

/* ─── ① A REAL MEMBER, JOINED THROUGH THE REAL FRONT DOOR ────────────────── */
B.spend("a member joins");
const cookies = await signIn(browser);
const handle = cookies.handle;
const email = `${handle}@pantara.test`;
const OLD = "a gate drives the product";           /* `_base.mjs`'s own */
const NEW = "a password nobody guessed either";

/* ⛔ THE SECOND BROWSER IS THE WHOLE POINT. It holds the session the reset has
   to kill, and it is signed in BEFORE the reset is asked for. */
const held = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await held.addCookies(cookies);
const pHeld = await held.newPage();
await pHeld.goto(`${BASE}/record`, { waitUntil: "domcontentloaded" });
await settle(pHeld);
const heldInFirst = pHeld.url().includes(`/record/${handle}`);
if (!heldInFirst) findings.push("⛔ COULD NOT SET UP — the second browser was not signed in before the reset");

/* ─── ② THE DOOR OFFERS A WAY OUT OF BEING LOCKED OUT ────────────────────── */
B.spend("the door names the way out");
const stranger = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await stranger.newPage();
await p.goto(`${BASE}/enter`, { waitUntil: "domcontentloaded" });
await settle(p);
const offered = await p.locator('a[href="/forgot"]').count();
if (!offered) findings.push("the sign-in door offers no way to reset a forgotten password");

/* ─── ③ ⛔ AN ADDRESS WITH NO ACCOUNT AND ONE WITH AN ACCOUNT READ THE SAME ──
   *This is the assertion the row is named for and the one two of the six
   reference flows fail: "Unregistered email error".* */
B.spend("a known address and an unknown one");
const nobody = `nobody-${Date.now().toString(36)}@pantara.test`;
const askKnown = await p.request.post(`${BASE}/api/forgot`, { data: { email }, headers: from(RUN) });
const askUnknown = await p.request.post(`${BASE}/api/forgot`, { data: { email: nobody }, headers: from(RUN) });
const saidKnown = JSON.stringify(await askKnown.json().catch(() => ({})));
const saidUnknown = JSON.stringify(await askUnknown.json().catch(() => ({})));
const sameAnswer = askKnown.status() === askUnknown.status() && saidKnown === saidUnknown;
if (!sameAnswer)
  findings.push(`⛔ the reset door answers differently for a known address — ${askKnown.status()} ${saidKnown} against ${askUnknown.status()} ${saidUnknown}`);

/* ─── ④ A WRONG CODE IS REFUSED, AND SAYS NOTHING ABOUT THE ADDRESS ──────── */
B.spend("a wrong code");
const bad = await p.request.post(`${BASE}/api/reset`, { data: { email, code: "000000", password: NEW }, headers: from(RUN) });
const badSays = String((await bad.json().catch(() => ({}))).error ?? "");
const wrongRefused = !bad.ok();
if (!wrongRefused) findings.push("⛔ a code that was never sent reset the password");
if (!/wrong|already been used|expired/i.test(badSays))
  findings.push(`the refusal does not say what is wrong with the code: "${badSays.slice(0, 70)}"`);
if (/does not exist|no account|not a member|unregistered/i.test(badSays))
  findings.push("⛔ the refusal says something about whether the address exists");

/* ─── ⑤ ⛔ A VERIFY CODE IS NOT A RESET CODE ───────────────────────────────

   > ⛔ **THE FIRST VERSION OF THIS STEP WAS THE GATE DESCRIBING ITSELF, AND IT
   > REPORTED A FAULT THAT WAS ITS OWN.** *It read `.data/last-code.json` after
   > step ③ had already asked for a reset — so the "join code" it tried was the
   > RESET code, which of course reset the password.* **`ROUND-19` §③, in
   > miniature: 862 of 876 findings were the instrument describing itself.**

   ⚑ **SO IT USES A SECOND ACCOUNT THAT HAS NOT VERIFIED**, whose live code is
   a `verify` one and nothing else. *`signIn` proves the address as part of
   joining, so an account made through it can never be in this state — this one
   is joined by hand and left where a real member sits between reading the mail
   and typing the digits.* */
B.spend("an unverified account's verify code, tried as a reset");
const un = `unv${Date.now().toString(36)}`;
const unEmail = `${un}@pantara.test`;
const cUn = await browser.newContext();
const pUn = await cUn.newPage();
await pUn.goto(`${BASE}/welcome`, { waitUntil: "domcontentloaded" });
const made = await pUn.request.post(`${BASE}/api/join`, {
  data: { handle: un, email: unEmail, password: OLD, kind: "person", picked: ["SC"], capital: "none",
          consent: { record: "public", card: "private", contact: "members" } },
});
let crossed = false, verifyCode = null;
if (made.ok()) {
  verifyCode = codeFor(unEmail);
  if (verifyCode) {
    const cross = await pUn.request.post(`${BASE}/api/reset`, { data: { email: unEmail, code: verifyCode, password: NEW }, headers: from(RUN) });
    crossed = cross.ok();
    if (crossed) findings.push("⛔ THE CODE SENT TO PROVE AN ADDRESS ALSO RESET THE PASSWORD — `purpose` is not being read");
  }
}
await cUn.close();
if (!verifyCode) findings.push("COULD NOT TEST the purpose rule — no verify code was readable for the second account");

/* ─── ⑥ THE REAL CODE, THE NEW PASSWORD, AND EVERY SESSION ───────────────── */
B.spend("the real code");
const asked = await p.request.post(`${BASE}/api/forgot`, { data: { email }, headers: from(RUN) });
const resetCode = asked.ok() ? codeFor(email) : null;
if (!resetCode) {
  /* ⛔ AND IT NAMES WHICH OF THE TWO THINGS WENT WRONG. *A gate that says "no
     mail provider" when the limiter refused is a gate lying about its own
     failure — which is the exact thing this one caught about itself.* */
  console.log(asked.ok()
    ? "\n  ⛔ COULD NOT MEASURE — no mail provider and no .data/last-code.json, so the code cannot be read.\n"
    : `\n  ⛔ COULD NOT MEASURE — /api/forgot answered ${asked.status()}, so no code was minted: ${String((await asked.json().catch(() => ({}))).error ?? "").slice(0, 90)}\n`);
  await browser.close(); process.exit(2);
}
const done = await p.request.post(`${BASE}/api/reset`, { data: { email, code: resetCode, password: NEW }, headers: from(RUN) });
const body = await done.json().catch(() => ({}));
const changed = done.ok();
if (!changed) findings.push(`the real code did not reset the password: ${JSON.stringify(body).slice(0, 90)}`);
const killed = Number(body.killed ?? 0);

/* ⛔ AND IT IS SINGLE USE. */
const twice = await p.request.post(`${BASE}/api/reset`, { data: { email, code: resetCode, password: NEW }, headers: from(RUN) });
const spent = !twice.ok();
if (!spent) findings.push("⛔ the same code reset the password twice — it is not single use");

/* ─── ⑦ ⛔ THE SESSION THAT WAS OPEN THE WHOLE TIME IS DEAD ───────────────── */
B.spend("the session held through the reset");
await pHeld.goto(`${BASE}/record`, { waitUntil: "domcontentloaded" });
await settle(pHeld);
const heldOut = !pHeld.url().includes(`/record/${handle}`);
if (!heldOut) findings.push(`⛔ the browser signed in before the reset still reads ${handle}'s record — the reset did not end the sessions`);

/* ─── ⑧ THE OLD PASSWORD IS DEAD AND THE NEW ONE WORKS ───────────────────── */
B.spend("the old password, then the new one");
const tryPassword = async (pw) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const pg = await c.newPage();
  await pg.goto(`${BASE}/enter`, { waitUntil: "domcontentloaded" });
  await settle(pg);
  await pg.locator("#en-email").fill(email).catch(() => {});
  await pg.locator("#en-pass").fill(pw).catch(() => {});
  await pg.locator("#en-go").first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(2200);
  const got = (await c.cookies()).some((x) => x.name === "pantara.session");
  await c.close();
  return got;
};
const oldDead = !(await tryPassword(OLD));
const newWorks = await tryPassword(NEW);
if (!oldDead) findings.push("⛔ the old password still signs in after the reset");
if (!newWorks) findings.push("the new password does not sign in");

/* ─── ⑨ THE LIMIT ─────────────────────────────────────────────────────────
   ⛔ *`CAPS.forgot.address` is 5 in fifteen minutes. This asks six times for one
   address and the last must be refused* — **and the refusal must still say
   nothing about whether the address exists.** */
B.spend("the limit");
const grind = `grind-${Date.now().toString(36)}@pantara.test`;
let capped = null, cappedSays = "";
for (let i = 0; i < 8 && capped === null; i++) {
  /* a source of its own, so the address cap is what fires and not the one beside it */
  const r = await p.request.post(`${BASE}/api/forgot`, { data: { email: grind }, headers: from(`10.9.9.${(Date.now() % 200) + 1}`) });
  if (r.status() === 429) { capped = i + 1; cappedSays = String((await r.json().catch(() => ({}))).error ?? ""); }
}
if (capped === null) findings.push("⛔ eight requests for one address and none was refused — the reset door has no limit");
if (cappedSays && /does not exist|no account|not a member|unregistered/i.test(cappedSays))
  findings.push("⛔ the rate-limit refusal says something about whether the address exists");

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL: the two things that are not readable off a page.
     A gate that has only ever printed ✓ is `ROUND-15`'s eleven unread rules
     one more time — `ROUND-18`: the thing to do is INJURE IT. */
  const caught = oldDead && heldOut && spent && !crossed && capped !== null;
  console.log(`\n  SELFTEST — the four assertions that cannot be read off a screen, on @${handle}.\n`);
  console.log(`    ${heldOut ? "✓" : "⛔"}  a session open THROUGH the reset is dead afterwards`);
  console.log(`    ${oldDead ? "✓" : "⛔"}  the old password stopped working`);
  console.log(`    ${spent ? "✓" : "⛔"}  the code cannot be spent twice`);
  console.log(`    ${!crossed ? "✓" : "⛔"}  a VERIFY code cannot reset a password`);
  console.log(`    ${capped !== null ? "✓" : "⛔"}  the door refuses the ${capped ?? "…"}th ask for one address\n`);
  console.log(`  ${caught ? "✓  every one of them is a state change, and every one of them held." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  RESET — @${handle} forgot a password and got back in\n`);
console.log(`    ${offered ? "✓" : "✗"}  the sign-in door offers the way out`);
console.log(`    ${sameAnswer ? "✓" : "✗"}  ⛔ an address with an account and one without read identically`);
console.log(`    ${wrongRefused ? "✓" : "✗"}  a wrong code is refused, and says nothing about the address`);
console.log(`    ${!crossed ? "✓" : "✗"}  ⛔ the code that proves an address cannot set a password`);
console.log(`    ${changed ? "✓" : "✗"}  the real code sets it — ${killed} session${killed === 1 ? "" : "s"} ended with it`);
console.log(`    ${spent ? "✓" : "✗"}  and it cannot be spent twice`);
console.log(`    ${heldOut ? "✓" : "✗"}  ⛔ a browser signed in before the reset can no longer read the record`);
console.log(`    ${oldDead ? "✓" : "✗"}  ⛔ the old password is dead`);
console.log(`    ${newWorks ? "✓" : "✗"}  the new one works`);
console.log(`    ${capped !== null ? "✓" : "✗"}  ⛔ the ${capped ?? "…"}th ask for one address is refused, and still says nothing\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Losing a password is an inconvenience, not the loss of the account.\n");
process.exit(0);
