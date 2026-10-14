/* ─── ROUND 36 · N3 · THE PROJECT SURVIVES THE POST ─────────────────────────

   ⛔ **THE ROW'S END:** *"a member cuts a block, chooses how it is posted,
   presses Post — and afterwards there is a project in the record that has their
   objective, their shape and their jobs in it. `/projects` shows it to them,
   and the pill's sentence is true."*

   > # ⛔ **THE PILL SAID "Posted — 5 jobs as one block" AND THERE WAS NO BLOCK.**
   > *`agreeCut` wrote five independent job rows; `projects` was `id` and `label`
   > and **nothing had ever written into it**; and `/projects` read the fixture,
   > so a real member's own work was invisible on the page built to index it.*

   ⚑ **AND THE CHOICE BETWEEN `one`, `sequence` AND `parallel` — which
   `making.ts` calls "the decision a person is actually making here" — lived in
   a React variable and died at the act.** *It is not cosmetic: the same five
   jobs are 31 weeks in sequence and 25 in parallel.*

     npm run project                                                        */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 420, label: "project", every: 20 });
const findings = [];
const browser = await chromium.launch();

const creds = await signIn(browser);
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();
const settle = async () => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(1600);
};

/* ─── ① CUT, CHOOSE A SHAPE, AGREE ────────────────────────────────────────── */
B.spend("cutting and agreeing");
await p.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle();
const box = p.locator("textarea, input[type=text]").first();
if (await box.count()) {
  await box.fill("I want a settlement layer for perps clearing on mainnet", { timeout: 8000 }).catch(() => {});
  const go = p.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first();
  if (await go.count()) { await go.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(4200); }
}
await settle();
/* ⛔ THE SHAPE IS CHOSEN, AND READ BACK — WHICH IS THE WHOLE OF "STORED, NOT
   INFERRED". *Asserting a button was pressed proves nothing: driven, the Studio
   passed the CARD's id (`seq`) where the act wanted the shape (`sequence`), the
   act validated the unknown value down to its default, and every post in this
   product stored `parallel`. It type-checked and it ran clean.* **So this gate
   chooses `in order` and requires the product to SAY "in order" afterwards.** */
const inOrder = p.locator("button").filter({ hasText: /in order/ }).first();
const choseSequence = (await inOrder.count()) > 0;
if (choseSequence) { await inOrder.click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(900); }

const agree = p.locator("button").filter({ hasText: /^Agree it · \d+ jobs?$/ }).first();
if (!(await agree.count())) {
  console.log("\n  ⛔ COULD NOT MEASURE — the cut was not saved, so there is no `agreeCut` to drive.\n");
  await browser.close(); process.exit(2);
}
await agree.click({ timeout: 8000 }).catch(() => {});
const yes = p.locator("button").filter({ hasText: /^(Yes, do it|Send it|Do it)$/ }).first();
await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
if (await yes.count()) await yes.click({ timeout: 8000 }).catch(() => {});
await p.waitForTimeout(4200);

/* ─── ② ⛔ THE PILL SAYS ONLY WHAT IS TRUE ─────────────────────────────────── */
const pill = await p.locator("main").innerText().catch(() => "");
const code = ([...pill.matchAll(/\bBL-\d{4}\b/g)].map((m) => m[0]))[0] ?? null;
if (!code) findings.push(`⛔ the post named no project — the pill says “${(pill.match(/Posted —[^\n]*/) ?? [])[0] ?? "nothing"}”`);
if (/as one block/.test(pill)) findings.push("⛔ the pill still says “as one block” without naming one — that sentence was the lie");

/* ─── ③ ⛔ AND IT IS IN THE RECORD, ON THE PAGE BUILT TO INDEX IT ──────────── */
B.spend("reading it back");
await p.goto(`${BASE}/projects`, { waitUntil: "domcontentloaded" });
await settle();
const onPage = code ? (await p.locator("main").innerText().catch(() => "")).includes(code) : false;
if (code && !onPage) findings.push(`⛔ ${code} is not on /projects — a member's own work is invisible on the page built to index it`);

/* ⛔ AND A RELOAD SHOWS THE SAME PROJECT. *A React variable survives neither.* */
await p.reload({ waitUntil: "domcontentloaded" });
await settle();
const afterReload = code ? (await p.locator("main").innerText().catch(() => "")).includes(code) : false;
if (code && !afterReload) findings.push(`⛔ ${code} is gone after a reload — it was never in the record`);

/* ─── ④ ⛔ AND THE PROJECT HAS ITS JOBS AND ITS OBJECTIVE ─────────────────── */
let hasJobs = false, hasObjective = false, said = false, titled = false;
if (code) {
  await p.goto(`${BASE}/block/${code}`, { waitUntil: "domcontentloaded" });
  await settle();
  const t = await p.locator("main").innerText().catch(() => "");
  /* ⛔ AND IT IS NOT THE SAME SENTENCE TWICE. *Driven at 1440 and 390 before it
     was fixed: the overlay had no title to give a member's project, so the `h1`
     and the line under it were byte-identical. A green gate saw nothing — this
     is the assertion rule 2 taught it.* */
  const h1 = (await p.locator("main h1").first().innerText().catch(() => "")).trim();
  const under = (await p.locator("main h1").first().evaluate((e) => e.nextElementSibling?.textContent ?? "").catch(() => "")).trim();
  titled = !!h1 && h1 !== under;
  if (!titled) findings.push(`⛔ ${code} prints its objective as its title AND as the line under it — “${h1.slice(0, 48)}” twice`);
  /* ⛔ AND NO SENTENCE ABOUT A CHAIN WHERE THERE IS NO CHAIN. */
  if (/\b1 jobs\b/.test(t)) findings.push(`⛔ ${code} says “1 jobs in sequence” — the singular case had never rendered until a member made a block with no chain`);
  hasJobs = /\b[A-Z]{2}-\d{4}\b/.test(t);
  hasObjective = /settlement layer/i.test(t);
  /* ⛔ AND IT SAYS WHICH OF THE THREE ITS OWNER CHOSE. */
  said = /posted in order/i.test(t);
  if (choseSequence && !said) findings.push(`⛔ ${code} does not say the order its owner chose — the shape was stored and nothing reads it, or it was stored wrong`);
  if (!hasJobs) findings.push(`⛔ ${code} has no jobs in it — the jobs did not learn which project they are in`);
  if (!hasObjective) findings.push(`⛔ ${code} does not carry the member's own objective`);
}

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  PROJECT — @${creds.handle} cut a block and posted it\n`);
console.log(`    ${t(choseSequence)}  a shape was chosen, and it is a decision the member makes`);
console.log(`    ${t(!!code)}  ⛔ the post made a project in the record — ${code ?? "none"}`);
console.log(`    ${t(!/as one block/.test(pill))}  ⛔ and the pill says only what is true`);
console.log(`    ${t(onPage && afterReload)}  ⛔ \`/projects\` shows it, and a reload shows the same one`);
console.log(`    ${t(hasJobs && hasObjective)}  ⛔ and it has their jobs and their objective in it`);
console.log(`    ${t(said)}  ⛔ and the shape is STORED, not inferred — the page says “posted in order”`);
console.log(`    ${t(titled)}  ⛔ and it has a TITLE, not its own sentence printed twice\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  The project survives the post.\n");
process.exit(0);
