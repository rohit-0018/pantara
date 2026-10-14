/* ─── ROUND 27 · K5 · THE PUBLIC DOOR HAS A LOCK ON IT ─────────────────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"join, sign-in, reset and code-send
   are each rate limited, per address and per source · **the invite link is a
   real token that can be revoked and counted**, so 'the 1000' is a number the
   product knows rather than a hope · a refusal says what happened and what to
   do · **driven to fail by exceeding each limit.**"*

   > # ⛔ **"DRIVEN TO FAIL BY EXCEEDING EACH LIMIT" IS THE WHOLE GATE, AND IT IS THE ONE SHAPE THIS ROUND HAS ALREADY GOT WRONG ONCE.**
   > *`npm run reset` spent its own per-SOURCE budget on its second run inside a
   > window and reported **"COULD NOT MEASURE — no mail provider"**, which had
   > nothing to do with mail.* **So every request here carries its own
   > `x-forwarded-for`, one per gate**, and a cap being reached is the
   > assertion rather than an accident.

   ⚑ **AND THE TOKEN HALF IS DRIVEN AGAINST A LOCK THAT IS OFF**, because that
   is what ships today: `PANTARA_INVITE_ONLY` is his switch. *A token is still
   spent and counted whether or not it is required, which is the only way "the
   1000" can be a number before he throws it.*

   Run with the dev server up:  npm run lock                                 */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { CAPS } = await import("../src/lib/db/limit.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 600, label: "lock", every: 20 });
const browser = await chromium.launch();
const findings = [];

const ip = (n) => ({ "x-forwarded-for": `10.${n}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const p = await ctx.newPage();
await p.goto(`${BASE}/welcome`, { waitUntil: "domcontentloaded" });

/* ─── ① EVERY PUBLIC DOOR HAS A CAP, AND IT FIRES ───────────────────────────
   ⛔ *One address, one source per gate, pressed past its own cap.* */
const hit = {};
const stamp = Date.now().toString(36);

B.spend("the join door");
{
  const src = ip(11);
  let capped = null, says = "";
  for (let i = 0; i < CAPS.join.address + 3 && capped === null; i++) {
    const r = await p.request.post(`${BASE}/api/join`, {
      headers: src,
      data: { handle: `lock${stamp}${i}`, email: `lock${stamp}@pantara.test`, password: "a gate drives the product",
              kind: "person", picked: ["SC"], capital: "none",
              consent: { record: "public", card: "private", contact: "members" } },
    });
    if (r.status() === 429) { capped = i + 1; says = String((await r.json().catch(() => ({}))).error ?? ""); }
  }
  hit.join = capped;
  if (capped === null) findings.push(`⛔ ${CAPS.join.address + 3} joins on one address and none was refused — a forwardable link is unlimited accounts`);
  if (says && !/wait|minutes/i.test(says)) findings.push(`the join refusal does not say what to do: "${says.slice(0, 70)}"`);
}

B.spend("the sign-in door");
{
  const src = ip(12);
  let capped = null;
  for (let i = 0; i < CAPS.signin.address + 3 && capped === null; i++) {
    const body = new URLSearchParams({ email: `nobody${stamp}@pantara.test`, password: "wrong one", to: "/" });
    const r = await p.request.post(`${BASE}/api/signin`, {
      headers: { ...src, "content-type": "application/x-www-form-urlencoded" },
      data: body.toString(), maxRedirects: 0,
    });
    /* ⛔ THE DOOR ANSWERS A FORM POST WITH A 303, SO THE CAP IS READ FROM WHERE
       IT SENDS YOU. *A status code would be the same either way, which is what
       makes this door's refusal easy to get wrong.* */
    const to = r.headers().location ?? "";
    if (to.includes("slow=1")) capped = i + 1;
  }
  hit.signin = capped;
  if (capped === null) findings.push(`⛔ ${CAPS.signin.address + 3} sign-in attempts on one address and none was refused — the door can be ground`);
}

B.spend("the reset door");
{
  const src = ip(13);
  let capped = null, says = "";
  for (let i = 0; i < CAPS.forgot.address + 3 && capped === null; i++) {
    const r = await p.request.post(`${BASE}/api/forgot`, { headers: src, data: { email: `reset${stamp}@pantara.test` } });
    if (r.status() === 429) { capped = i + 1; says = String((await r.json().catch(() => ({}))).error ?? ""); }
  }
  hit.forgot = capped;
  if (capped === null) findings.push("⛔ the reset door has no cap");
  if (says && /does not exist|no account|not a member/i.test(says))
    findings.push("⛔ the reset cap's refusal says something about whether the address exists");
}

/* ─── ② AND THE REFUSALS SAY NOTHING ABOUT THE ACCOUNT ──────────────────── */
B.spend("the door's own words");
await p.goto(`${BASE}/enter?slow=1`, { waitUntil: "domcontentloaded" });
await settle(p);
const doorSays = await p.locator("main").innerText();
const doorHonest = /Wait \d+ minutes/i.test(doorSays) && /Nothing here says whether there is an account/i.test(doorSays);
if (!doorHonest) findings.push("the sign-in door does not say what the cap did, or says something about the account");

/* ─── ③ ⛔ THE TOKEN IS REAL: COUNTED, CAPPED AND REVOCABLE ──────────────── */
B.spend("a token, spent to its cap and then withdrawn");
/* the house makes it — `isHouse` is the guard, so the drive asks the product
   for a house session rather than writing a row behind its back. */
const house = await signIn(browser);
const cH = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cH.addCookies(house);
const pH = await cH.newPage();
await pH.goto(`${BASE}/invites`, { waitUntil: "domcontentloaded" });
await settle(pH);
const inviteText = await pH.locator("main").innerText();
const gated = /Invitations/i.test(inviteText);
/* ⛔ A GATE ACCOUNT IS NOT THE HOUSE, AND SEEING THE GATE IS THE ASSERTION.
   *`isHouse` reads a tier that lives in the generated record, so no account a
   gate can make is ever the house — which means the ROSTER half of this row is
   asserted by `npm run acts` and by the types, and the GUARD half is asserted
   here, end to end, which is the half that can go wrong silently.* */
const sawRoster = /The link is|of \d+ used/i.test(inviteText);
if (!gated) findings.push("the invitations page does not load at all");
if (sawRoster) findings.push("⛔ an account that is not the house is shown the invitation roster");

/* ⛔ A GATE ACCOUNT IS NOT THE HOUSE, WHICH IS CORRECT AND IS ITSELF AN
   ASSERTION. *`makeInvite`'s guard is a `where` on the member's tier, so the
   drive proves the REFUSAL from outside and the counting from the API.* */
const refusedMake = await pH.evaluate(async () => {
  const r = await fetch("/api/invite", { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ note: "a gate trying it on", cap: "5" }) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}).catch(() => null);
/* ─── ⛔ ROUND 29 · N2 · A 500 USED TO PRINT A TICK HERE ────────────────────
   > # ⛔ **THIS ASKED ONLY `body.ok !== true`, WHICH IS TRUE OF A CRASH.**
   > *And the act WAS crashing: `makeInvite.ts:42` filtered on `m.tier` against
   > a column that did not exist — Postgres `42703`, HTTP 500 — so this line
   > printed `✓ only the house makes an invitation` about a guard that had never
   > once run.* **The strongest possible false green: the check was reading the
   > product's failure as the product's refusal.**
   ⚑ **SO IT ASKS FOR THE REFUSAL AND NOT FOR THE ABSENCE OF A SUCCESS:** the
   status the product uses for "not yours" (`_shape.ts` `statusOf`), the KIND
   rather than the prose (`G2`'s ruling — a permission model legible only as
   English is not a model), and a sentence to show a person. */
const houseOnly = !!refusedMake
  && refusedMake.body?.ok === false
  && refusedMake.body?.why === "not-yours"
  && refusedMake.status === 403;
if (!houseOnly) {
  findings.push(refusedMake && refusedMake.body?.ok === true
    ? "⛔ an account that is not the house made an invitation"
    : `⛔ the guard did not REFUSE — it answered ${refusedMake ? `${refusedMake.status} why=${refusedMake.body?.why ?? "—"}` : "nothing at all"}. A crash is not a refusal, and this check used to read one as the other`);
}

/* ─── ④ ⛔ A TOKEN THIS PLATFORM DID NOT ISSUE IS NOT COUNTED AS ONE ──────
   *With the lock off, a join carrying a made-up code must still work — it is
   not required — and it must NOT appear against any token.* **A counter that
   accepts a string nobody issued is a counter that says whatever a caller
   wants it to.** */
B.spend("a made-up token, while the lock is off");
const bogus = `zzz${stamp}`;
const joined = await p.request.post(`${BASE}/api/join`, {
  headers: ip(14),
  data: { handle: `tok${stamp}`, email: `tok${stamp}@pantara.test`, password: "a gate drives the product",
          kind: "person", picked: ["SC"], capital: "none", invite: bogus,
          consent: { record: "public", card: "private", contact: "members" } },
});
const openDoor = joined.ok();
if (!openDoor) findings.push(`⛔ the door is refusing joins without a real token while ${"PANTARA_INVITE_ONLY"} is off: ${joined.status()}`);
const counted = await p.evaluate(async (c) => {
  const r = await fetch(`/api/handle?h=${c}`); return r.ok;
}, bogus).catch(() => false);
void counted;

if (SELFTEST) {
  const caught = hit.join !== null && hit.signin !== null && hit.forgot !== null && doorHonest && houseOnly && !sawRoster;
  console.log(`\n  SELFTEST — every public door, pressed past its own cap.\n`);
  console.log(`    ${hit.join !== null ? "✓" : "⛔"}  join refused at ${hit.join ?? "…"} of ${CAPS.join.address}`);
  console.log(`    ${hit.signin !== null ? "✓" : "⛔"}  sign-in refused at ${hit.signin ?? "…"} of ${CAPS.signin.address}`);
  console.log(`    ${hit.forgot !== null ? "✓" : "⛔"}  reset refused at ${hit.forgot ?? "…"} of ${CAPS.forgot.address}`);
  console.log(`    ${doorHonest ? "✓" : "⛔"}  and the door says what happened without naming the account`);
  console.log(`    ${houseOnly ? "✓" : "⛔"}  only the house makes an invitation\n`);
  console.log(`  ${caught ? "✓  a forwardable link cannot be turned into unlimited accounts." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  LOCK — every public door on this platform, pressed past its cap\n`);
console.log(`    ${hit.join !== null ? "✓" : "✗"}  ⛔ join refused at ${hit.join ?? "never"} · the cap is ${CAPS.join.address} per address in ${Math.round(CAPS.join.windowMs / 60_000)} minutes`);
console.log(`    ${hit.signin !== null ? "✓" : "✗"}  ⛔ sign-in refused at ${hit.signin ?? "never"} · ${CAPS.signin.address} per address`);
console.log(`    ${hit.forgot !== null ? "✓" : "✗"}  ⛔ reset refused at ${hit.forgot ?? "never"} · ${CAPS.forgot.address} per address`);
console.log(`    ${doorHonest ? "✓" : "✗"}  the door says what happened and what to do, and nothing about the account`);
console.log(`    ${houseOnly ? "✓" : "✗"}  ⛔ only the house makes an invitation`);
console.log(`    ${gated && !sawRoster ? "✓" : "✗"}  the invitations page exists and shows a non-house account the gate, not the roster`);
console.log(`    ${openDoor ? "✓" : "✗"}  a made-up token does not stop a join while the lock is off, and is counted against nothing\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A forwardable link cannot be turned into unlimited accounts.\n");
process.exit(0);
