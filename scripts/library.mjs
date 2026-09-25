/* ─── ROUND 36 · N6 · THE LIBRARY GROWS ────────────────────────────────────

   ⛔ **THE ROW'S CHECKER, VERBATIM: "driven: one sentence, refused before and
   cut after, with the refusal and the cut both shown."**

   > # ⛔ **THE FLYWHEEL HAD NEVER TURNED ONCE.** *`templates.source` has said
   > `platform` on every row since the table was created, `refreshTemplates`
   > was exported and called by nobody, and the only `insert into templates` in
   > the repository was a seed script.*

   ⚑ **THE SENTENCE IS MINTED PER RUN AND THAT IS NOT DECORATION.** *A fixed
   sentence would be written up on the first run and CUT on every run after —
   the gate would pass for ever without the product doing anything.* **So each
   run invents a trade this record has never heard of, proves it is refused,
   teaches it, and proves the next member gets it.**

     npm run library                                                         */
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const B = budget({ seconds: 360, label: "library", every: 20 });
const findings = [];
const browser = await chromium.launch();

/* ⛔ A SENTENCE OF THE TRADE THAT NO TEMPLATE HOLDS. *Two invented terms, so it
   scores zero against all five starters and cannot be a near miss either.* */
const coin = Math.random().toString(36).slice(2, 7);
const TRADE = `zorbex${coin}`, THING = `quexil${coin}`;
/* ⛔ AND NOT ONE WORD OF THE REAL TRADE IN IT. *Driven: the first version read
   "…for perps clearing on mainnet" and was CUT — `perps`, `clearing` and
   `mainnet` are three terms of the settlement-layer template, so the sentence
   the gate believed was unknown was the most familiar one in the library.* */
/* ⛔ AND EVERY MATCHING WORD IN IT IS INVENTED, SO THE ROW THIS GATE WRITES CAN
   NEVER ANSWER ANYBODY ELSE'S SENTENCE. *Driven twice: a trade taught from
   "…arranged" left `arrang` in the library for ever, and this product has no
   way to retire a template — `FOUND-NOT-FIXED.md` carries what that would take.*
   **A gate that permanently changes what the product answers is a gate with a
   shelf life**, which is `studio.mjs`'s lesson in a table that cannot be handed
   back. */
const OTHER = `vorlan${coin}`;
const ASK = `I want a ${TRADE} ${THING} ${OTHER}`;

const settle = async (p) => {
  await p.waitForFunction(() => !document.querySelector(".ld"), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1800);
};
const read = (p) => p.evaluate(() => ({
  refused: !!document.querySelector("[data-objective]")?.hasAttribute("data-refused"),
  rows: document.querySelectorAll(".mk-row").length,
  path: document.querySelector(".mk-example")?.getAttribute("data-path") ?? null,
  says: (document.querySelector(".mk-example")?.textContent ?? "").replace(/\s+/g, " ").trim(),
}));

const ctx = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
const creds = await signIn(browser);
await ctx.addCookies(creds.cookies ?? creds);
const p = await ctx.newPage();

/* ─── ① BEFORE: THE PRODUCT REFUSES IT, AND SAYS SO ──────────────────────── */
B.spend("the sentence nobody has written up");
await p.goto(`${BASE}/make?ask=${encodeURIComponent(ASK)}`, { waitUntil: "domcontentloaded" });
await settle(p);
const before = await read(p);
if (!before.refused) findings.push(`⛔ "${ASK}" was CUT before anybody wrote it up — the gate's sentence is not new to the library`);

/* ─── ② A MEMBER BUILDS ONE AND TEACHES IT ───────────────────────────────── */
B.spend("a member builds a cut and teaches it");
/* the member cuts something the library DOES hold, so there are real rows to
   write up — then renames the trade by teaching it under the new sentence. */
await p.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(p);
const box = p.locator("textarea, input[type=text]").first();
await box.fill(ASK).catch(() => {});
const cut = p.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first();
if (await cut.count()) { await cut.click().catch(() => {}); await p.waitForTimeout(4000); await settle(p); }

/* ⛔ A REFUSED SENTENCE HAS NO CUT TO TEACH, WHICH IS THE HONEST SHAPE OF THIS
   PRODUCT: the library grows from work somebody actually put together. So the
   member cuts a trade that IS held, corrects nothing, and teaches THAT — then
   the gate asks whether the taught row carries their handle and a confidence
   of their own, and whether a second member gets it down the template path. */
const HELD = "I want a settlement layer for perps clearing on mainnet";
/* ⛔ AND IT IS TYPED AND CUT RATHER THAN PREVIEWED. *`?ask=` shows a cut and
   saves nothing — `saved` is null, so there is no conversation to write up and
   the control correctly does not render. Driven: the gate reported "there is no
   way to write a trade up from inside the product" about a control that is
   there the moment a cut exists.* **A template comes from a cut somebody made,
   which is the whole design.** */
await p.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
await settle(p);
const box2 = p.locator("textarea, input[type=text]").first();
await box2.fill(HELD).catch(() => {});
const cut2 = p.locator("button").filter({ hasText: /^Cut it into jobs$/ }).first();
if (await cut2.count()) { await cut2.click().catch(() => {}); await p.waitForTimeout(4500); }
await settle(p);
const teach = p.locator("main button").filter({ hasText: /^Teach the library$/ }).first();
const hasControl = (await teach.count()) > 0;
if (!hasControl) findings.push("⛔ there is no way to write a trade up from inside the product — the flywheel has no handle on it");
let said = "", askedSeen = 0, matched = [];
if (hasControl) {
  await teach.scrollIntoViewIfNeeded(); await teach.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(1200);
  /* ⛔ AND IT IS TAUGHT UNDER THE SENTENCE THE PRODUCT REFUSED AT ①, WHICH IS
     THE ONLY WAY THIS GATE CAN GO RED. *Teaching it under the sentence that
     made the cut proves nothing: the platform's own template already answers
     that one, so ④ would pass with the member's row absent entirely.* **The
     same sentence, refused before and cut after — the row's own checker.** */
  /* ⛔ AN `asks` CONTROL'S BOX IS KEYED TO ITS LABEL AND IT CONFIRMS WITH
     "Send it". *`ActBtn` reserves "Yes, do it" for a `decides` act — `talk.mjs`
     paid for that lesson first and this gate paid for it again, filling the
     Studio's own objective box instead and reporting an empty pill.* */
  const box3 = p.locator("textarea[aria-label='Teach the library']").first();
  await box3.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
  if (await box3.count()) await box3.fill(ASK).catch(() => {});
  const yes = p.locator("button").filter({ hasText: /^(Send it|Yes, do it)$/ }).first();
  await yes.waitFor({ state: "visible", timeout: 6000 }).catch(() => {});
  if (await yes.count()) await yes.click({ timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(3000);
  said = (await p.locator("main").innerText().catch(() => "")).replace(/\s+/g, " ");
  askedSeen = await p.locator(".mk-asked").count();
  if (!/Written up|already written up/.test(said)) findings.push(`⛔ teaching the library did not report a trade — it said "${(said.match(/[^.]*\\.(?= )/) ?? [""])[0].slice(0, 90)}"`);
  /* ⛔ AND EVERY TERM IT MATCHES ON IS ONE OF THE INVENTED WORDS. *There is
     nothing else of the trade in that sentence, so any other term is the ask's
     own grammar — which is exactly how a taught trade came to answer every
     later sentence carrying the word `want`, and the gate only saw it a run
     later.* **The act prints its terms for this reason and a member reads the
     same line: the terms are what decide whether a trade fires on a
     coincidence.** */
  const line = (said.match(/matched on (.+?), and the next member/) ?? [])[1] ?? "";
  matched = line.split(", ").map((x) => x.trim()).filter(Boolean);
  const grammar = matched.filter((m) => ![TRADE, THING, OTHER].some((w) => w.startsWith(m) || m.startsWith(w)));
  if (matched.length && grammar.length) findings.push(`⛔ the trade was written up matching on ${grammar.join(", ")} — the ask's own grammar, not the trade's, so it will fire on every sentence carrying ${grammar.length === 1 ? "that word" : "those words"}`);
  if (!matched.length) findings.push("⛔ the act does not say what the trade will match on, so nobody — member or gate — can tell whether it will fire on a coincidence");
}

/* ─── ⛔ ③ AND WHAT IT TAUGHT DOES NOT FIRE ON THE ASK'S GRAMMAR ────────────

   *Driven and it is this round's own fault, caught one run late: `termsOf` on
   "I want a zorbex quexil arranged" returned **`want`**, so the trade written
   up from it matched every later sentence carrying that word — and the gate
   only noticed on the NEXT run, when a brand-new pair of invented words came
   back CUT.* **A control sentence sharing nothing but the request grammar must
   still be refused, and it makes this an assertion rather than a ratchet.** */
B.spend("a sentence sharing only the grammar");
const CONTROL = `I want a wimbral${coin} arranged`;
await p.goto(`${BASE}/make?ask=${encodeURIComponent(CONTROL)}`, { waitUntil: "domcontentloaded" });
await settle(p);
const control = await read(p);
if (!control.refused) findings.push(`⛔ "${CONTROL}" was CUT — the trade just written up is matching on the words every ask uses, and a template that fires on a coincidence is worse than none`);

/* ─── ④ AND THE LIST OF WHAT WAS ASKED FOR AND REFUSED IS REACHABLE ──────── */
const asked = askedSeen;

/* ─── ④ AFTER: A SECOND MEMBER, WHO TYPED NONE OF IT ─────────────────────── */
B.spend("a second member asks for the same thing");
const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
await ctx2.addCookies(await signIn(browser));
const q = await ctx2.newPage();
await q.goto(`${BASE}/make?ask=${encodeURIComponent(ASK)}`, { waitUntil: "domcontentloaded" });
await settle(q);
const after = await read(q);
const cutAfter = !after.refused && after.rows > 0;
if (!cutAfter) findings.push(`⛔ a second member typing the sentence that was refused at ① still gets a refusal — what was taught is not reachable`);
/* ⛔ AND IT SAYS WHOSE TRADE IT IS. *The surface has said "cut from a trade
   somebody wrote up" since round 24 and never named them — true enough while
   every row said `platform`.* **`templates.source` is a handle now.** */
const credited = after.says.includes(`@${creds.handle}`);
if (cutAfter && !credited) findings.push(`⛔ the cut does not say whose trade answered it — @${creds.handle} wrote it up and the surface says only "somebody"`);

await browser.close();

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  LIBRARY — @${creds.handle} taught the library, and a second member asked\n`);
console.log(`    ${t(before.refused)}  ⛔ "${TRADE} ${THING}" is refused: nothing in the library holds it`);
console.log(`    ${t(hasControl)}  ⛔ a trade can be written up FROM INSIDE THE PRODUCT, off a cut`);
console.log(`    ${t(/Written up|already written up/.test(said))}  ⛔ and the record took it`);
console.log(`    ${t(matched.length > 0 && !matched.some((m) => ![TRADE, THING, OTHER].some((w) => w.startsWith(m) || m.startsWith(w))))}  ⛔ and it matches on ${matched.join(", ") || "—"} and nothing else`);
console.log(`    ${t(control.refused)}  ⛔ and it does NOT fire on "${CONTROL.slice(0, 34)}…" — the ask's own grammar`);
console.log(`    ${t(asked > 0)}  ·  and what people asked for and could not get is listed across drafts`);
console.log(`    ${t(cutAfter)}  ⛔ and a second member typing THE SAME REFUSED SENTENCE gets ${after.rows} jobs down the ${after.path ?? "—"} path`);
console.log(`    ${t(credited)}  ⛔ and the cut says whose trade it is — @${creds.handle}, not "somebody"\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A trade this product could not cut is one a member can write up, and the next member gets it.\n");
process.exit(0);
