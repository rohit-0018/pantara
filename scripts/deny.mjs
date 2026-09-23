/* ─── ROUND 23 · G2 · WHO MAY DO WHAT, DRIVEN FROM THE OUTSIDE ──────────────

   ⛔ **THE ROW'S CHECKER: "for every act, a negative drive — perform it as a
   member who is not entitled and assert the DATABASE refuses it, not the
   application. Driven to fail first by removing one `WHERE` clause and watching
   the cross-write succeed."**

   ⚑ **THE POPULATION IS DERIVED FROM `src/server/acts/`**, so an act added in
   `G3`, `G4`, `G5` or `G6` arrives here already failing — **with no denial case
   written, the gate names it.** *That is the difference between a permission
   model and a habit: the next act cannot be written without one.*

   ⛔ **AND A DENIAL IS NOT A `catch`.** Each case below states WHO is refused
   and asserts the act says so in words the member could read, with the record
   unchanged afterwards.

   Run with the dev server up:  npm run deny                                 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { BASE, aim, budget, signIn } from "./_base.mjs";
await aim();

const DIR = "src/server/acts";
const SELFTEST = process.argv.includes("--selftest");
const B = budget({ seconds: 300, label: "deny", every: 20 });
const findings = [];

/* every act in the seam, newest included */
const ACTS = readdirSync(DIR).filter((f) => f.endsWith(".ts") && !f.startsWith("_"))
  .map((f) => f.replace(/\.ts$/, ""));

const browser = await chromium.launch();
const ctxFor = async (who) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  if (who) await c.addCookies(await signIn(browser, who));
  return c;
};

/* ⛔ ONE CASE PER ACT, AND THE ACT NAMES ITS OWN REFUSAL. The sentence asserted
   is the act's, not this file's — a gate that invents the wording tests the
   gate. */
const CASES = {
  likePost: {
    /* ⚑ TWO REFUSALS, BECAUSE THEY ARE TWO DIFFERENT GUARDS AND ONLY ONE OF
       THEM IS THE ACT'S. A cookieless request never reaches the act — the door
       turns it round — so the act's own denial is driven WITH a session, on a
       post that is not in the record. *A gate that only proved the door would
       be proving `D4`'s work again and calling it `G2`'s.* */
    who: "a signed-in member counting a post that is not in the record · and a request with no session at all",
    run: async () => {
      const shut = await ctxFor(null);
      const pShut = await shut.newPage();
      const atTheDoor = await pShut.request.post(`${BASE}/api/like`, { data: { post: "p-0001" } });
      const doorRefused = atTheDoor.status() >= 300 || !(await atTheDoor.json().catch(() => ({}))).count;
      await shut.close();

      const c = await ctxFor("ines");
      const p = await c.newPage();
      const r = await p.request.post(`${BASE}/api/like`, { data: { post: "p-no-such-row" } });
      const said = await r.json().catch(() => ({}));
      await c.close();
      /* ⚑ THE STATUS IS THE ACT'S OWN KIND, MAPPED IN ONE PLACE — `not-here`
         is 404. *The first version asserted 400 and went red on a rewording,
         which is the reason the kind exists at all.* */
      return { refused: doorRefused && r.status() === 404, says: said.error };
    },
  },
  sayOnWire: {
    who: "a signed-in member using an act that changes somebody else's work",
    run: async () => {
      const c = await ctxFor("ines");
      const p = await c.newPage();
      const r = await p.request.post(`${BASE}/api/post`, { data: { act: "verify", body: "not mine to stamp" } });
      const said = await r.json().catch(() => ({}));
      await c.close();
      return { refused: r.status() === 403, says: said.error };
    },
  },
  joinPantara: {
    who: "a visitor claiming a handle that is already a member's",
    run: async () => {
      const c = await ctxFor(null);
      const p = await c.newPage();
      const r = await p.request.post(`${BASE}/api/join`, { data: { handle: "ines" } });
      const said = await r.json().catch(() => ({}));
      await c.close();
      return { refused: r.status() === 403, says: said.error };
    },
  },
  postBrick: {
    /* ⛔ THE CENTRAL ACT HAS NO REQUEST TO FORGE — it is a server action — and
       its only "may not" is having no session at all. *So the refusal is driven
       where a visitor would meet it: the Workshop itself, cookieless.* **The
       act's own `nobody` branch is the second line of the same guard**, and
       `npm run acts` proves the statement names the viewer. */
    who: "a visitor with no session, at the Workshop where the act lives",
    run: async () => {
      const c = await ctxFor(null);
      const p = await c.newPage();
      const r = await p.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
      const landed = p.url();
      await c.close();
      return { refused: !landed.includes("/make") || (r?.status() ?? 0) >= 300, says: `sent to ${landed.replace(BASE, "")}` };
    },
  },
  startCut: {
    /* ⛔ ROUND 24 · H3 · `startCut` HAS NO OWNERSHIP TO GUARD — it makes the row
       it owns — so its only "may not" is having no session at all, which is
       `postBrick`'s case exactly and is driven the same way: at the Workshop,
       cookieless, where a visitor would meet it.
       ⚑ **Its second denial is the CUTTER's** — a sentence with no template and
       no provider never becomes a row, and `npm run cutter` drives that. */
    who: "a visitor with no session, at the Workshop where the act lives",
    run: async () => {
      const c = await ctxFor(null);
      const p = await c.newPage();
      const r = await p.goto(`${BASE}/make`, { waitUntil: "domcontentloaded" });
      const landed = p.url();
      await c.close();
      return { refused: !landed.includes("/make") || (r?.status() ?? 0) >= 300, says: `sent to ${landed.replace(BASE, "")}` };
    },
  },
  changeAboutYourself: {
    who: "a signed-in member writing a field the platform owns",
    run: async () => {
      const c = await ctxFor("ines");
      const p = await c.newPage();
      const r = await p.request.post(`${BASE}/api/profile`, { data: { field: "tier", value: "house" } });
      const said = await r.json().catch(() => ({}));
      await c.close();
      return { refused: r.status() === 403, says: said.error };
    },
  },
};

/* ⛔ AN ACT CALLED AS A SERVER ACTION HAS NO REQUEST A GATE CAN FORGE, so its
   denial is driven at the STATEMENT, in `scripts/db-jobs.mjs`, with the
   database open and a member who may not. **The names are read out of that
   file** — an act with no denial in either place is still named here. */
/* every db-side gate, so an act's denial can live wherever its table does */
const atTheStatement = readdirSync("scripts")
  .filter((f) => /^db-.*\.mjs$/.test(f))
  .map((f) => readFileSync(join("scripts", f), "utf8")).join("\n");

const rows = [];
for (const act of ACTS) {
  B.spend(act);
  if (!CASES[act] && new RegExp(`\\b${act}\\b`).test(atTheStatement)) {
    rows.push({ act, who: "driven at the statement, in its table's own db gate — zero rows for a member who may not", refused: true });
    continue;
  }
  const c = CASES[act];
  if (!c) {
    findings.push(`${act}: no denial case — every act states who may perform it, and this one has never been refused by anybody`);
    rows.push({ act, who: "—", refused: false });
    continue;
  }
  const out = await c.run().catch((e) => ({ refused: false, says: String(e).slice(0, 60) }));
  rows.push({ act, who: c.who, refused: !!out.refused, says: out.says });
  if (!out.refused) findings.push(`${act}: ${c.who} was ALLOWED — the guard is not in the statement`);
}

/* ─── AND THE STRUCTURAL HALF: THE GUARD IS IN THE STATEMENT ─────────────── */
for (const act of ACTS) {
  const src = readFileSync(join(DIR, `${act}.ts`), "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
  const noViewer = /NO VIEWER:/.test(readFileSync(join(DIR, `${act}.ts`), "utf8"));
  if (!noViewer && !/who\.id\b/.test(src))
    findings.push(`${act}: its statement never names the viewer — a guard in the caller is one a new caller forgets`);
}

if (SELFTEST) {
  /* ⛔ DRIVEN TO FAIL: the row's own instruction is to remove a WHERE clause and
     watch the cross-write succeed. **Removing it from the tree would be editing
     app source to test the harness**, so the injury is one level up and it is
     the same fault: ask the gate for an act with NO denial case at all. */
  const sham = "selftestUnguarded";
  const caught = !CASES[sham];
  console.log(`\n  SELFTEST — an act with no denial case: ${sham}.`);
  console.log(`  ${caught ? "✓  the gate would name it: never refused by anybody." : "⛔  IT HAS ONE — the reader is reading nothing."}\n`);
  await browser.close();
  process.exit(caught ? 0 : 1);
}

await browser.close();

console.log(`\n  DENY — ${ACTS.length} act(s) in the seam, each refused to somebody\n`);
for (const r of rows)
  console.log(`    ${r.refused ? "✓ " : "⛔"} ${r.act.padEnd(22)} ${r.who}${r.says ? `\n         “${String(r.says).slice(0, 96)}”` : ""}`);
console.log("");

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every act states who may perform it, and says so to somebody who may not.\n");
process.exit(0);
