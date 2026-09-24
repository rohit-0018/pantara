/* ─── ROUND 32 · P3 · THE LAST SCREEN OF THE JOIN FUNNEL TELLS THE TRUTH ────

   ⛔ **THE ROW'S CHECKER: "driven through the funnel twice, once each way."**

   > # ⛔ **ONE STRING COMPARISON, AND IT MADE A PANEL UNREACHABLE AND A FIGURE ALWAYS ZERO.**
   > *`Onboard.tsx` stored the capital picker's DISPLAY LABEL — "£1m – £10m" —
   > and compared it against the record's band CODES — `["1m-10m",
   > "over-10m"]`. They are never equal, so `clearsFor` was structurally `[]`
   > for everybody, forever.* **The `<Stat>` read "0 rooms you already clear"
   > under a panel promising "your first screen is already full", and the whole
   > "Rooms whose door you already clear" panel was code nothing could reach.**

   ⚑ **`first-cheque` IS THE ONLY ROOM THAT CAN EVER QUALIFY** — *four societies
   route by bar and only `cadence`'s has `minDelivered` and `minStanding` both
   at zero.* **So the two ways through are: `£1m – £10m` + the `Capital` chip →
   one room; anything else → none, honestly.**

   ⛔ **AND THE OPPOSITE FAULT IS THE ONE THIS CODE ALREADY PAID FOR** — *round
   nine: a version that told a member they cleared a room they did not, by
   reading two of the five legs of the bar.* **So the gate asserts the TRUE
   number in both directions, never that something was found to show.**

     npm run funnel                                                         */
import { chromium } from "playwright";
import { BASE, aim, budget } from "./_base.mjs";
await aim();

const B = budget({ seconds: 300, label: "funnel", every: 20 });
const browser = await chromium.launch();
const findings = [];

/* the six answers, as a person gives them */
const walk = async (p, { capital, field }) => {
  await p.goto(`${BASE}/onboarding`, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(2400);
  const h = `fun${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;
  /* ⛔ STEP ONE IS THREE ANSWERS, NOT ONE. *Driven: the first version filled the
     handle and found `Next` disabled — the door asks for a handle, an address
     AND a password before it will move.* */
  await p.locator('input[placeholder="yourname"]').first().fill(h, { timeout: 6000 }).catch(() => {});
  await p.locator('input[placeholder="you@example.com"]').first().fill(`${h}@pantara.test`, { timeout: 6000 }).catch(() => {});
  await p.locator('input[placeholder="12 characters at least"]').first().fill("a gate drives the product", { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const next = async () => {
    const b = p.locator("button").filter({ hasText: /^(Next|Claim a handle)$/ }).first();
    if (await b.count()) { await b.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(900); }
  };
  await next();                                    /* handle → kind */
  await p.locator("button", { hasText: /A person/ }).first().click({ timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(500); await next();       /* kind → fields */
  await p.locator("button", { hasText: new RegExp(field) }).first().click({ timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500); await next();       /* fields → capital */
  await p.locator("button", { hasText: new RegExp(capital.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })
    .first().click({ timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500); await next();       /* capital → consent */
  /* ⛔ THE CONSENT STEP IS THREE LADDERS RENDERED FLAT — twelve buttons, four
     per question, and no group attribute to aim at. *Driven: a
     `[data-consent=…]` selector matched nothing and `Next` stayed disabled.*
     **"Anyone" is the first rung of all three, so its three occurrences are one
     answer each.** */
  for (const i of [0, 1, 2]) {
    const g = p.locator("button").filter({ hasText: /^Anyone$/ }).nth(i);
    if (await g.count()) { await g.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(350); }
  }
  await p.waitForTimeout(400); await next();       /* consent → the last screen */
  await p.waitForTimeout(1600);
  const main = await p.locator("main").innerText().catch(() => "");
  return { handle: h, main };
};

const read = (main) => ({
  clears: (main.match(/(\d+)\s*\n?\s*rooms? you already clear/i) ?? [])[1] ?? null,
  saysNone: /None yet\. A room opens on what you have delivered/i.test(main),
  panel: /Rooms whose door you already clear/i.test(main),
  firstCheque: /First Cheque/i.test(main),
});

/* ─── ① THE WAY THAT SHOULD CLEAR A ROOM ────────────────────────────────── */
B.spend("£1m – £10m and the Capital field");
const c1 = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const p1 = await c1.newPage();
const yes = read((await walk(p1, { capital: "£1m – £10m", field: "Capital" })).main);
if (!yes.panel || !yes.firstCheque)
  findings.push(`⛔ a member declaring £1m – £10m in Capital is shown no room — panel ${yes.panel}, First Cheque ${yes.firstCheque}, stat ${JSON.stringify(yes.clears)}`);
await c1.close();

/* ─── ② ⛔ AND THE WAY THAT SHOULD CLEAR NONE, HONESTLY ──────────────────── */
B.spend("None declared");
const c2 = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const p2 = await c2.newPage();
const no = read((await walk(p2, { capital: "None declared", field: "Design" })).main);
if (no.panel || no.firstCheque)
  findings.push("⛔ a member declaring no capital in Design is shown a room they do not clear — round nine's fault, back");
if (no.clears === "0")
  findings.push('⛔ the last screen still prints a bare "0 rooms you already clear" under a panel promising the first screen is already full');
if (!no.saysNone)
  findings.push(`⛔ with no rooms cleared the screen says nothing a member can act on — it should say why, not print a figure`);
await c2.close();
await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  FUNNEL — what the last screen says about the rooms you clear\n`);
console.log(`    ${t(yes.panel && yes.firstCheque)}  ⛔ £1m – £10m + Capital → the room is named: First Cheque ${t(yes.firstCheque)}, panel ${t(yes.panel)}`);
console.log(`    ${t(!no.panel && !no.firstCheque)}  ⛔ None declared + Design → no room is claimed`);
console.log(`    ${t(no.saysNone && no.clears !== "0")}  ⛔ and the zero is a sentence a member can act on, not a figure under a promise\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The last screen of the funnel tells the truth about which rooms you clear.\n");
process.exit(0);
