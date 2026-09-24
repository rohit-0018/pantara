/* ─── ROUND 28 · L2 · A SOCIETY IS A ROW, AND A MEMBER CAN JOIN ONE ────────

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"a member joins a society and is on
   the roster **when they come back tomorrow** — and a society Pantara curated
   says so in its own words."* · *"**driven: two brand-new members, one clears a
   bar and one does not.**"*

   > # ⛔ **THE DRIVE MAKES ITS OWN SOCIETY, AND THE ROW SAYS WHY.**
   > *The four seeded `route: "bar"` societies need `minDelivered` 6 / 3 / **0**
   > / 12 and `minStanding` 62 / 55 / **0** / 70, and even the 0/0 one gates on
   > domain `CP` plus capital band `1m-10m|over-10m`.* **None is clearable by
   > anyone this round can make** — so the drive opens a room through the
   > product, which is `L2`'s other half anyway.

   ⚑ **AND THE ROOM IT OPENS HAS A BAR OF ZERO, SO THE "DOES NOT CLEAR" HALF
   NEEDS A DIFFERENT DOOR.** *The seeded rooms supply it: one of the four with a
   real bar refuses a brand-new member by a named clause, which is the exact
   sentence `lib/bar.ts` promises.*

   ⛔ **"WHEN THEY COME BACK TOMORROW" IS A SECOND BROWSER, NOT A RELOAD.** *A
   reload can be served from anything; a fresh context with the same cookie
   asks the record.*

   Run with the dev server up:  npm run room:join                           */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
import "./_ts.mjs";
await aim();

const { SOCIETIES } = await import("../src/lib/seed.ts");
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 480, label: "room:join", every: 20 });
const browser = await chromium.launch();
const findings = [];

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForFunction(() => {
    const t = document.querySelector("main")?.innerText ?? "";
    const w = window; const s = w.__p === t; w.__p = t; return s;
  }, null, { timeout: 9000, polling: 300 }).catch(() => {});
};
const press = async (page, label, note) => {
  const btn = page.locator("button").filter({ hasText: label }).first();
  if (!(await btn.count())) return `no control matching "${label}"`;
  await btn.click({ timeout: 8000 }).catch(() => {});
  const go = page.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
  await go.waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  if (!(await go.count())) return "no confirm control";
  if (note) {
    const box = page.locator("textarea").last();
    if (await box.count()) await box.fill(note, { timeout: 6000 }).catch(() => {});
  }
  await go.click({ timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2600);
  const no = await page.locator(".cmp-refused").first().innerText().catch(() => null);
  return no ? `refused: ${no}` : null;
};

/* ─── ① A MEMBER OPENS A ROOM AND IS ITS FIRST MEMBER ───────────────────── */
B.spend("a member opens a room");
const A = await signIn(browser);
const cA = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cA.addCookies(A);
const pA = await cA.newPage();
await pA.goto(`${BASE}/societies`, { waitUntil: "domcontentloaded" });
await settle(pA);

const label = `drive-${Date.now().toString(36)}`;
await pA.locator('input[aria-label="Name the room"]').fill(label, { timeout: 8000 }).catch(() => {});
await pA.locator('input[aria-label="What is it for?"]').fill("Anybody may walk into this one.", { timeout: 8000 }).catch(() => {});
await pA.locator("#sc-make").click({ timeout: 8000 }).catch(() => {});
await pA.waitForURL((u) => u.pathname.startsWith("/society/"), { timeout: 15000 }).catch(() => {});
const madeIt = pA.url().includes(`/society/${label}`);
if (!madeIt) findings.push(`⛔ opening a room did not land on it — @${A.handle} is on ${pA.url()}`);

await settle(pA);
const onNew = await pA.locator("main").innerText();
const makerIsIn = new RegExp(`@?${A.handle}`).test(onNew);
if (!makerIsIn) findings.push("⛔ the member who opened the room is not on its roster");

/* ─── ② ⛔ AND IT IS THERE TOMORROW — A SECOND BROWSER, SAME MEMBER ──────── */
B.spend("coming back tomorrow");
const cA2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cA2.addCookies(A);
const pA2 = await cA2.newPage();
await pA2.goto(`${BASE}/society/${label}`, { waitUntil: "domcontentloaded" });
await settle(pA2);
const stillThere = new RegExp(`@?${A.handle}`).test(await pA2.locator("main").innerText());
if (!stillThere) findings.push("⛔ the room is gone in a fresh browser — it was never a row");
await cA2.close();

/* ─── ③ A SECOND MEMBER CLEARS ITS BAR OF ZERO AND JOINS ────────────────── */
B.spend("somebody else joins it");
const Bm = await signIn(browser);
const cB = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cB.addCookies(Bm);
const pB = await cB.newPage();
await pB.goto(`${BASE}/society/${label}`, { waitUntil: "domcontentloaded" });
await settle(pB);
const joined = await press(pB, /^Join —/, "");
if (joined) findings.push(`the second member could not join a room with a bar of zero: ${joined}`);

/* ⛔ AND THE ROSTER SAYS SO, IN A THIRD BROWSER. */
const cB2 = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
await cB2.addCookies(Bm);
const pB2 = await cB2.newPage();
await pB2.goto(`${BASE}/society/${label}`, { waitUntil: "domcontentloaded" });
await settle(pB2);
const onRoster = new RegExp(`@?${Bm.handle}`).test(await pB2.locator("main").innerText());
if (!onRoster) findings.push(`⛔ @${Bm.handle} joined and is not on the roster tomorrow`);
await cB2.close();

/* ─── ④ ⛔ AND A REAL BAR REFUSES THEM, BY A NAMED CLAUSE ────────────────── */
B.spend("a bar nobody new can clear");
const hard = SOCIETIES.find((s) => s.route === "bar" && s.bar && s.bar.minDelivered > 0);
let refusedBy = null, namedClause = false, serverRefused = false;
if (hard) {
  await pB.goto(`${BASE}/society/${hard.id}`, { waitUntil: "domcontentloaded" });
  await settle(pB);
  const onHard = await pB.locator("main").innerText();
  namedClause = /Refused, and the clause is named/i.test(onHard)
    && new RegExp(`jobs confirmed ≥ ${hard.bar.minDelivered}|standing ≥ ${hard.bar.minStanding}`).test(onHard);
  refusedBy = !(await pB.locator("button").filter({ hasText: /^Join —/ }).count());
  if (!namedClause) findings.push(`⛔ ${hard.id} refuses a brand-new member and does not name the clause`);
  if (!refusedBy) findings.push(`⛔ ${hard.id}'s bar is not met and the join control is still offered`);

  /* ─── ⛔ AND THE SERVER REFUSES IT TOO, WITH THE SURFACE OUT OF THE WAY ───
     > *Driven: removing the bar check from `joinSociety` changed NOTHING this
     > gate could see, because the page hides the control when the bar is not
     > met — so the gate was testing the surface's refusal and calling it the
     > server's.* **The row says "checks the bar SERVER-SIDE", and a claim that
     > can only be tested through the surface is untestable by construction.** */
  const direct = await pB.evaluate(async (id) => {
    const r = await fetch("/api/join-room", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ society: id }) });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  }, hard.id).catch(() => null);
  serverRefused = !!direct && direct.body?.ok !== true;
  const serverSays = String(direct?.body?.error ?? "");
  if (!serverRefused) findings.push(`⛔ the ACT let a member who does not clear ${hard.id}'s bar straight in — the guard is only on the surface`);
  else if (!/bar is not met/i.test(serverSays))
    findings.push(`the server's refusal does not name the bar: "${serverSays.slice(0, 70)}"`);
} else findings.push("COULD NOT TEST a real bar — no seeded society has one");

/* ─── ⑤ HIS WORDS FOR A ROOM PANTARA MADE ───────────────────────────────── */
B.spend("Pantara curated");
const curated = SOCIETIES.find((s) => s.house);
let saysCurated = false, notCurated = true;
if (curated) {
  await pB.goto(`${BASE}/society/${curated.id}`, { waitUntil: "domcontentloaded" });
  await settle(pB);
  saysCurated = /Pantara curated/i.test(await pB.locator("main").innerText());
  if (!saysCurated) findings.push(`⛔ ${curated.id} is curated and does not say so in his words`);
}
/* ⛔ AND A ROOM A MEMBER MADE DOES NOT CLAIM IT. *`house` is true on five of
   nine, so a label every room got would be four rooms claiming something
   untrue.* */
await pB.goto(`${BASE}/society/${label}`, { waitUntil: "domcontentloaded" });
await settle(pB);
notCurated = !/Pantara curated/i.test(await pB.locator("main").innerText());
if (!notCurated) findings.push("⛔ a room a member opened says Pantara curated it");

if (SELFTEST) {
  const caught = madeIt && stillThere && !joined && onRoster && namedClause && !!refusedBy && serverRefused && notCurated;
  console.log(`\n  SELFTEST — the six things a roster has to survive, on ${label}.\n`);
  console.log(`    ${madeIt && stillThere ? "✓" : "⛔"}  a room opened through the product is there in a fresh browser`);
  console.log(`    ${!joined && onRoster ? "✓" : "⛔"}  a second member joins and is on the roster tomorrow`);
  console.log(`    ${namedClause ? "✓" : "⛔"}  a bar that is not met names the clause`);
  console.log(`    ${refusedBy ? "✓" : "⛔"}  and the join control is not offered at all`);
  console.log(`    ${serverRefused ? "✓" : "⛔"}  and the ACT refuses it with the surface out of the way`);
  console.log(`    ${notCurated ? "✓" : "⛔"}  and a member's room does not claim Pantara made it\n`);
  console.log(`  ${caught ? "✓  a society is a row, and joining one writes another." : "⛔  ONE OF THEM DID NOT — read the list above."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  ROOM:JOIN — @${A.handle} opened ${label}, and @${Bm.handle} walked in\n`);
console.log(`    ${madeIt ? "✓" : "✗"}  opening a room lands on it`);
console.log(`    ${makerIsIn ? "✓" : "✗"}  ⛔ and the maker is its first member`);
console.log(`    ${stillThere ? "✓" : "✗"}  ⛔ it is there in a fresh browser — it is a row, not a session`);
console.log(`    ${!joined ? "✓" : "✗"}  a second member clears a bar of zero and joins`);
console.log(`    ${onRoster ? "✓" : "✗"}  ⛔ and is on the roster tomorrow`);
console.log(`    ${namedClause ? "✓" : "✗"}  ⛔ ${hard ? hard.id : "a real bar"} refuses them and names the clause`);
console.log(`    ${refusedBy ? "✓" : "✗"}  and offers no join control at all`);
console.log(`    ${serverRefused ? "✓" : "✗"}  ⛔ and the ACT refuses it too, with the surface out of the way`);
console.log(`    ${saysCurated ? "✓" : "✗"}  a room Pantara made says “Pantara curated”`);
console.log(`    ${notCurated ? "✓" : "✗"}  ⛔ and a room a member made does not\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A society is a row, and joining one writes another.\n");
process.exit(0);
