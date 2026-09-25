/* ─── ROUND 36 · N2 · THE MODEL PATH HIS RULING AUTHORISED ACTUALLY EXISTS ──

   ⛔ **THE ROW'S END:** *"a sentence no template fits reaches a configured model
   and comes back as rows the record prices — and with no provider enabled,
   nothing changes and the Studio refuses exactly as it does today."*

   > # ⛔ **THE ORDERING IS THE RULING AND IS NOT NEGOTIABLE.**
   > *`cutter.ts`, verbatim: "template first means the common case is
   > deterministic and auditable, and the model is the fallback rather than the
   > default. If that ordering is ever inverted for convenience, this round's
   > honesty goes with it."* **So the first thing asserted is that a sentence the
   > LIBRARY answers is still answered by the library, with a model enabled.**

   ⛔ **AND IT DRIVES A STAND-IN IT STARTS ITSELF, WHICH THE ROW REQUIRES RATHER
   THAN PERMITS.** *"No key exists in this repo and none will, so 'reached' is
   driven against a provider implementation you register and a `providers` row
   you insert, not against a commercial endpoint."* ⚑ **And the round's own
   dissent: a model is the one component that cannot be made deterministic, so
   this asserts its SHAPE and its REFUSALS, never its content.**

     npm run modelpath                                                      */
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { createServer as probe } from "node:net";

const free = () => new Promise((r) => { const s = probe(); s.listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
const DIR = mkdtempSync(path(tmpdir(), "pantara-model-"));
const PORT = await free();

/* the stand-in: it answers whatever this gate tells it to */
let answer = "rows";
let asked = null;
const stand = createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c));
  req.on("end", () => {
    asked = (() => { try { return JSON.parse(b); } catch { return null; } })();
    if (answer === "slow") return;                       /* never replies: drives the timeout */
    if (answer === "refuse") { res.writeHead(500); return res.end("{}"); }
    const reg = asked?.registry ?? [];
    const rows = answer === "empty" ? []
      : answer === "invented" ? [{ typeCode: "NOT.A.REAL.CODE", title: "invented", dependsOn: [] }]
      /* ⛔ CODES THE RECORD CAN ACTUALLY PRICE. *The first version took the
         first three in the registry and they were all THIN — fewer than three
         settled comparables — so `priced()` correctly returned 0 and the gate
         reported a product fault that was its own choice of answer.* **A stand-in
         must return a plausible answer, not merely a well-shaped one.** */
      : (PRICEABLE.length ? PRICEABLE : reg).slice(0, 3)
          .map((t, i) => ({ typeCode: t.code, title: `${t.name} for the thing asked for`, dependsOn: i ? [i] : [] }));
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ rows }));
  });
});
await new Promise((r) => stand.listen(PORT, r));

process.env.PANTARA_DB_DIR = DIR;
process.env.PANTARA_MODEL_URL = `http://127.0.0.1:${PORT}/cut`;
process.env.PANTARA_MODEL_KEY = "a-stand-in-this-gate-invented-worth-nothing";

import "./_ts.mjs";
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { TEMPLATES } = await import("../src/lib/db/templates.ts");
const { STARTERS } = await import("../src/lib/cut/starters.ts");
const { cutFor } = await import("../src/lib/cut/cutter.ts");
const { price, priced } = await import("../src/lib/making.ts");
const { TYPE_BY_CODE } = await import("../src/lib/taxonomy.ts");
/* the registry entries the record has three or more settled comparables for */
const PRICEABLE = Object.values(TYPE_BY_CODE)
  .map((t) => ({ code: t.code, domain: t.domain, name: t.name }))
  .filter((t) => !priced(t.domain, t.code).thin);

const findings = [];
const done = (c) => { try { stand.close(); } catch {} try { rmSync(DIR, { recursive: true, force: true }); } catch {} process.exit(c); };

if (typeof ready === "function") await ready();
await sql(`select 1`);
TEMPLATES.push(...STARTERS);

const UNFITTED = "I want somebody to run the door at my nightclub on Fridays";
const FITTED = "I want to launch a settlement layer for perps clearing on mainnet.";

/* ─── ① WITH THE TABLE EMPTY, NOTHING CHANGES ─────────────────────────────── */
const before = await cutFor(UNFITTED);
if (before.ok) findings.push("⛔ with no provider row the Studio cut a sentence no template fits — the shipping state is a refusal");

/* ─── ② A PROVIDER IS NAMED, ENABLED AND REACHED ──────────────────────────── */
const { randomUUID } = await import("node:crypto");
await sql(`insert into providers (id, label, model, cost_per_cut, enabled, created_at)
           values ($1::uuid, 'http', 'a-stand-in', 1, true, $2::bigint)`, [randomUUID(), Date.now()]);

answer = "rows"; asked = null;
const got = await cutFor(UNFITTED);
const reached = asked !== null;
if (!reached) findings.push("⛔ an enabled provider was never reached");
if (!got.ok) findings.push(`⛔ the model path did not answer: ${got.says}`);
else {
  if (got.path !== "model") findings.push(`⛔ the cut does not carry \`path: "model"\` — it says ${JSON.stringify(got.path)}, so a member cannot see it was a guess`);
  if (!/http/.test(got.from ?? "")) findings.push(`⛔ the cut does not name the provider — from is ${JSON.stringify(got.from)}`);
}
/* ⛔ AND THE REGISTRY TRAVELLED. *A cutter that does not know the 44 codes can
   only invent type codes, and an invented code cannot be priced or matched.* */
if (reached && !(asked.registry ?? []).length) findings.push("⛔ the provider was asked without the registry, so it can only invent type codes");

/* ⛔ EVERY PRICE STILL COMES FROM `making.ts`. */
const unpriced = got.ok ? got.rows.every((r) => r.openingPrice === 0) : false;
/* ⛔ AND ON THIS STORE A PRICE OF ZERO IS CORRECT, WHICH IS AN INTERACTION
   BETWEEN TWO ROUNDS AND IS WORTH WRITING DOWN. *This gate brings its own empty
   `PANTARA_DB_DIR`, so round 31 `P3`'s `unseedIfFresh` empties the generated
   record — and `priced()` counts SETTLED COMPARABLES, of which a fresh store has
   none.* **So "every price comes from `making.ts`" is asserted as: the provider
   returns none, and `price()` is the only thing that touches them.**
   ⛑ *The first version asserted a NON-ZERO price and was impossible by
   construction — it reported "the record is not reaching them" about a record
   that is correctly empty.* ⚑ **`npm run cut` drives the priced case against a
   store with a record in it; this drives the provider's half.** */
const pricedOk = got.ok && price(got.rows).length === got.rows.length;
if (got.ok && !unpriced) findings.push("⛔ the provider's rows arrived with prices on them — a provider may never return a price");
if (got.ok && !pricedOk) findings.push("⛔ `making.ts` did not run over the model's rows");

/* ─── ③ ⛔ AND THE ORDERING IS UNTOUCHED ──────────────────────────────────── */
asked = null;
const still = await cutFor(FITTED);
if (still.path !== "template") findings.push(`⛔ THE ORDERING IS INVERTED: a sentence the library answers came back as ${JSON.stringify(still.path)}`);
if (asked !== null) findings.push("⛔ the model was asked about a sentence the library already answers");

/* ─── ④ ⛔ THE THREE REFUSALS ──────────────────────────────────────────────── */
answer = "empty";
const none = await cutFor(UNFITTED);
if (none.ok) findings.push("⛔ a cut with no jobs in it was returned as a success — that is a refusal wearing a success");

answer = "invented";
const bad = await cutFor(UNFITTED);
if (bad.ok && bad.rows.length) findings.push("⛔ a row naming a code the registry does not hold was kept — inventing a nearest code is the one thing this product refuses");

answer = "refuse";
const ref = await cutFor(UNFITTED);
if (ref.ok) findings.push("⛔ a provider that refused the request produced a cut");

/* ⛔ AND THE TIMEOUT IS A REFUSAL, NOT A WAIT. *Twenty seconds is the contract.* */
answer = "slow";
const t0 = Date.now();
const slow = await cutFor(UNFITTED);
const waited = Date.now() - t0;
if (slow.ok) findings.push("⛔ a provider that never answered produced a cut");
if (waited > 25_000) findings.push(`⛔ the timeout is not twenty seconds — it waited ${(waited / 1000).toFixed(0)}s`);

/* ─── ⑤ ⛔ AND TURNING IT OFF RESTORES TODAY EXACTLY ──────────────────────── */
await sql(`update providers set enabled = false where label = 'http'`);
const after = await cutFor(UNFITTED);
if (after.ok) findings.push("⛔ a disabled provider still cut");
if (!after.ok && after.says !== before.says) findings.push(`⛔ with the provider off the refusal is not the one it ships with:\n        was “${before.says}”\n        now “${after.says}”`);

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  MODELPATH — the fallback his ruling authorised, driven against a stand-in\n`);
console.log(`    ${t(!before.ok)}  ⛔ with the table empty the Studio refuses, exactly as it ships`);
console.log(`    ${t(reached && got.ok && got.path === "model")}  ⛔ a provider is named, enabled and REACHED — and the cut says \`model\``);
console.log(`    ${t(unpriced && pricedOk)}  ⛔ it returns no prices, and \`making.ts\` prices its rows`);
console.log(`    ${t(still.path === "template")}  ⛔ and the ORDERING is untouched: the library answers what the library knows`);
console.log(`    ${t(!none.ok && !ref.ok && !slow.ok)}  ⛔ empty · refused · silent — three refusals, and the wait was ${(waited / 1000).toFixed(0)}s`);
console.log(`    ${t(!after.ok && after.says === before.says)}  ⛔ and turning it off restores today, word for word\n`);
console.log(`    ⚑ the stand-in is this gate's own. PANTARA_MODEL_URL and PANTARA_MODEL_KEY are HIS,`);
console.log(`      and no key is committed or stored in \`providers\` — that table names a provider.\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); done(1); }
console.log("  The model path exists, is reached, and is still the fallback.\n");
done(0);
