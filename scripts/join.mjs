/* ─── ROUND 22 · E1 · A STRANGER BECOMES A MEMBER ───────────────────────────

   ⛔ **THE ROW'S CHECKER, VERBATIM:** *run the funnel end to end in a browser as
   a person who does not exist **and who carries no cookie**; assert a member row
   appears; close the context, reopen, sign in, assert it is the same member.*
   **Driven to fail first by submitting a handle that is already taken.**

   ⚑ **THE COOKIELESS HALF IS NOT A DETAIL.** `D4` made every route session-gated
   and the funnel is one of four public routes. *If that set is not in the tree,
   this gate reaches the front door and measures it.*

   Run with the dev server up:  npm run join                                 */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
import { CREDENTIAL, fillFunnel, finishFunnel, proveAddress, stepOf } from "./_funnel.mjs";
await aim();

const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "join", every: 20 });
const browser = await chromium.launch();
const findings = [];
/* letters and digits only — the field strips everything else, and a gate that
   types what the field refuses is testing the gate */
const handle = `drive${Date.now().toString(36)}`;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 9000 }).catch(() => {});
  await p.waitForTimeout(400);
};
const fresh = async () => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  return c;
};

/* ─── ① A PERSON WHO DOES NOT EXIST, CARRYING NO COOKIE ─────────────────── */
const c1 = await fresh();
const p = await c1.newPage();
await p.goto(BASE + "/onboarding", { waitUntil: "domcontentloaded" });
await settle(p);
const reached = p.url().includes("/onboarding");
if (!reached) findings.push(`a visitor with no cookie cannot reach the funnel — landed on ${p.url()}`);
B.spend("the handle, refused and then free");

/* ─── ② A HANDLE THAT IS TAKEN IS REFUSED IN THE FORM ───────────────────── */
const box = p.locator('input[placeholder="yourname"]').first();
await box.fill("ines", { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1400);
const onTaken = await p.locator("main").innerText();
const refusedTaken = /Taken by a member who is already here/i.test(onTaken);
if (!refusedTaken) findings.push("a handle that is already a member's was not refused as it was typed");
const nextDisabled = await p.locator('button:has-text("Next"), button:has-text("Answer this first")').first()
  .isDisabled().catch(() => false);
if (!nextDisabled) findings.push("⛔ the funnel lets a taken handle through step one — the eight answers would be refused at the end");

/* ─── ③ A FREE ONE IS SAID TO BE FREE ───────────────────────────────────── */
await box.fill(handle, { timeout: 8000 }).catch(() => {});
await p.waitForTimeout(1400);
const onFree = await p.locator("main").innerText();
const saidFree = onFree.includes(`@${handle} is free`);
if (!saidFree) findings.push(`a free handle was not confirmed free — the field says: ${onFree.slice(0, 120).replace(/\n/g, " ")}`);

/* ─── ④ THE FUNNEL, END TO END ──────────────────────────────────────────── */
B.spend("the eight answers");
await fillFunnel(p, handle);
const arrived = await finishFunnel(p);

/* ─── ROUND 25 · J3 · THE CODE, WRONG AND THEN RIGHT ───────────────────────
   ⛔ **THE ROW'S OWN DRIVEN LINE: "join with a real address, receive the code,
   enter a WRONG one and be refused by name, enter the right one, and act."**
   ⚑ *The refusal must not say whether the address exists, so what is asserted
   is that it refuses and that its sentence covers all three ways a code can be
   no good — wrong, used, expired — without naming which.* */
let wrongRefused = false, wrongSays = "", proven = false, canAct = false;
if (arrived) {
  B.spend("a wrong code, then the right one");
  const bad = await p.request.post(`${BASE}/api/verify`, { data: { code: "000000" } });
  wrongRefused = !bad.ok();
  wrongSays = String((await bad.json().catch(() => ({}))).error ?? "");
  if (!wrongRefused) findings.push("⛔ a code that was never sent verified the address");
  if (!/wrong|already been used|expired/i.test(wrongSays))
    findings.push(`the refusal does not say what is wrong with the code: "${wrongSays.slice(0, 80)}"`);
  if (/does not exist|no account|not a member/i.test(wrongSays))
    findings.push("⛔ the refusal says something about whether the address exists");

  proven = (await proveAddress(p, handle)) === null;
  if (!proven) findings.push("the code that was sent did not prove the address");

  /* ⛔ AND THEN IT CAN ACT, WHICH IS THE OTHER HALF OF THE RULE. */
  const wrote = await p.request.post(`${BASE}/api/profile`, { data: { field: "bio", value: `joined ${handle}` } });
  canAct = wrote.ok();
  if (!canAct) findings.push("the account still cannot write after the address was proven");
}
if (!arrived) findings.push(`the funnel could not be completed — it stopped on "${await stepOf(p)}" with the last control disabled`);

const landed = p.url();
if (!landed.includes(`/record/${handle}`))
  findings.push(`the funnel did not land on the member's own record — it landed on ${landed}`);
const arrival = await p.locator("main").innerText().catch(() => "");
if (!arrival.includes(`@${handle}`)) findings.push("the arrival does not name the member it just made");

/* ─── ⑤ THE ROW EXISTS, ASKED THROUGH THE PRODUCT ───────────────────────── */
const asked = await p.evaluate(async (h) => (await fetch(`/api/handle?h=${h}`)).json(), handle).catch(() => null);
const rowExists = asked && asked.ok === false && /Taken/i.test(asked.why ?? "");
if (!rowExists) findings.push("after joining, the handle is still reported free — no member row was written");

/* ─── ⑥ CLOSE THE BROWSER, COME BACK, SIGN IN ───────────────────────────── */
B.spend("close it, come back, sign in");
await c1.close();
const c2 = await fresh();
const p2 = await c2.newPage();
await p2.goto(BASE + "/enter", { waitUntil: "domcontentloaded" });
await settle(p2);
/* ⛔ ROUND 25 · J4 · THE DOOR LISTS NOBODY, AND THAT IS THE ASSERTION NOW.
   *It used to click the member out of a list; the list is what `J4` deletes,
   and a gate that still clicked one would be keeping the hole alive.* */
const door = await p2.locator("main").innerText();
const listed = !/@[a-z0-9-]{3,}/.test(door);
if (!listed) findings.push("⛔ the door still names members — anyone with the URL can pick one");
await p2.locator("#en-email").fill(`${handle}@${CREDENTIAL.domain}`, { timeout: 8000 }).catch(() => {});
await p2.locator("#en-pass").fill(CREDENTIAL.password, { timeout: 8000 }).catch(() => {});
await p2.locator('button[type="submit"]').first().click({ timeout: 8000 }).catch(() => {});
await p2.waitForURL((u) => !u.pathname.startsWith("/enter"), { timeout: 15000 }).catch(() => {});
await p2.goto(BASE + "/record", { waitUntil: "domcontentloaded" });
await settle(p2);
const sameMember = p2.url().includes(`/record/${handle}`);
if (!sameMember) findings.push(`signing back in is not the same member — /record went to ${p2.url()}`);

/* ─── ⑦ ⛔ AND THE OLD PATH IS DEAD ─────────────────────────────────────────
   **`J4`'s own line: "a drive proves the old path is dead — post a bare handle
   at the sign-in route and be refused."** *The door was a `<form>` posting a
   handle to a server action; a form post carrying only a handle must now get a
   member nowhere.* ⚑ *It is checked by what it DOES — no session cookie — and
   not by a status code, because a server action answers 200 either way.* */
B.spend("a bare handle at the door");
const c3 = await fresh();
const p3 = await c3.newPage();
await p3.goto(BASE + "/enter", { waitUntil: "domcontentloaded" });
await settle(p3);
await p3.evaluate(async (h) => {
  const f = document.querySelector("form");
  if (!f) return;
  const i = document.createElement("input");
  i.name = "handle"; i.value = h; f.appendChild(i);
  /* the credential fields are `required`, so the browser would stop the submit
     before it left the page — a bare handle is exactly a submit with neither */
  for (const el of f.querySelectorAll("input[required]")) el.removeAttribute("required");
  f.requestSubmit();
}, handle);
await p3.waitForTimeout(2500);
const bareCookie = (await c3.cookies()).find((c) => c.name === "pantara.session");
const bareRefused = !bareCookie;
if (!bareRefused) findings.push("⛔ a bare handle posted to the door signed somebody in");

/* ⛔ AND AN INVENTED MEMBER CANNOT BE SIGNED IN AS AT ALL, which is `J4`'s
   fourth line. *The protagonist is the one this product was generated around
   and the one anybody would try; she has no credential row, so the door does
   not know her.* ⚑ **The password is irrelevant and that is the point** —
   `whoOwns` runs the comparison against a dummy hash so a missing address and a
   wrong password cost the same. */
await p3.goto(BASE + "/enter", { waitUntil: "domcontentloaded" });
await settle(p3);
await p3.locator("#en-email").fill("ines@pantara.test").catch(() => {});
await p3.locator("#en-pass").fill(CREDENTIAL.password).catch(() => {});
await p3.locator('button[type="submit"]').first().click({ timeout: 8000 }).catch(() => {});
await p3.waitForTimeout(2000);
const inventedIn = (await c3.cookies()).some((c) => c.name === "pantara.session");
const inventedOut = !inventedIn;
if (inventedIn) findings.push("⛔ an invented member was signed in as — the record's own members have a way in");
await c3.close();

if (SELFTEST) {
  const caught = refusedTaken && nextDisabled;
  console.log(`\n  SELFTEST — the taken handle "ines", submitted into the first field.`);
  console.log(`  ${caught ? "✓  refused in the form, and the step will not advance." : "⛔  IT WENT THROUGH."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  JOIN — a person who did not exist, carrying no cookie, is @${handle}\n`);
console.log(`    ${reached ? "✓" : "✗"}  the funnel is reachable with no session`);
console.log(`    ${refusedTaken && nextDisabled ? "✓" : "✗"}  a taken handle is refused AS IT IS TYPED, and step one will not advance`);
console.log(`    ${wrongRefused ? "✓" : "✗"}  a wrong code is refused, and the refusal says nothing about the address`);
console.log(`    ${proven ? "✓" : "✗"}  the code that was sent proves it`);
console.log(`    ${canAct ? "✓" : "✗"}  ⛔ and only then can the account write`);
console.log(`    ${saidFree ? "✓" : "✗"}  a free one is said to be free, in the field`);
console.log(`    ${landed.includes(`/record/${handle}`) ? "✓" : "✗"}  the last control is an act: it lands on the member's own record`);
console.log(`    ${rowExists ? "✓" : "✗"}  the row exists — the handle now reads as taken`);
console.log(`    ${listed ? "✓" : "✗"}  ⛔ the door names no members at all`);
console.log(`    ${bareRefused ? "✓" : "✗"}  ⛔ a bare handle at the sign-in route is refused`);
console.log(`    ${inventedOut ? "✓" : "✗"}  ⛔ and an invented member cannot be signed in as at all`);
console.log(`    ${sameMember ? "✓" : "✗"}  close the browser, come back with the credential: the same member\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A stranger becomes a member, and the row is theirs.\n");
process.exit(0);
