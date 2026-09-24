/* ─── ROUND 30 · M6 · A JOB IS POSTED AT THE PRICE THE MEMBER WAS SHOWN ─────

   ⛔ **THE ROW'S CHECKER: "driven: agree a cut, read the row back."**

   > # ⛔ **120 OF 120 JOBS AGREED OUT OF THE STUDIO SAT IN THE DATABASE AT ZERO.**
   > *`startCut` stored the cutter's RAW rows. `price()` lived inside
   > `shapes()`, which draws a screen — so the figure a member agreed to existed
   > only on the render, and `agreeCut` posted `r.openingPrice || 0` from the
   > stored row.* **The price a member saw and the price the record held were
   > computed by the same function and only one of them was ever written down.**

   ⛔ **IT DRIVES THE TWO ACTS, NOT THE STUDIO, AND THAT IS A CORRECTION.**
   *A browser version of this gate pressed the first agree-shaped control it
   found — which is `Post the block`, the `postBrick` path, one act per row with
   the price the BROWSER holds.* ⛔ **So it stayed GREEN on a tree injured at
   `startCut`, because `startCut` was never called.** *The two paths are
   different acts and only one of them is this row's.*
   ⚑ **`agreeCut` reads the STORED row, so what has to be asserted is what the
   store holds — and that is a record question, not a screen one.** *The
   `mails.mjs` shape: its own `PANTARA_DB_DIR`, the real acts, no server.*

   ⚑ **AND THE TRAP STAYS TRUE:** *a zero is legitimate where fewer than three
   of a type have settled* (`priced().thin`). **So what is asserted is that the
   record holds what `price()` says — not that the figure is non-zero.**

     npm run cut                                                            */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";

const DIR = mkdtempSync(path(tmpdir(), "pantara-cut-"));
process.env.PANTARA_DB_DIR = DIR;

import "./_ts.mjs";
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { cutFor } = await import("../src/lib/cut/cutter.ts");
const { price } = await import("../src/lib/making.ts");
const { hydrateTemplates } = await import("../src/lib/db/templates.ts");

const findings = [];
const done = (c) => { try { rmSync(DIR, { recursive: true, force: true }); } catch {} process.exit(c); };

const OBJECTIVE = "I want a settlement core with partial-fill accounting, audited";

try {
  if (typeof ready === "function") await ready();
  await sql(`select 1`);
  /* ⛔ A TEMPLATE, BECAUSE THE LIBRARY IS WHAT THE CUTTER CONSULTS FIRST AND
     THIS GATE'S DATABASE IS ITS OWN. *Driven: with an empty library the cutter
     refuses — "There are no templates written up at all, and no model is
     configured, so anything I returned would be invented" — which is round
     24's ruling working, not a fault.* ⚑ **So the gate writes one, exactly as
     an operator would, and the cut it drives is a real template match.** */
  await sql(
    `insert into templates (id, label, title, domain, matches, rows, source, confidence, created_at)
     values ($1::uuid, 'gate-settlement-core', 'A settlement core, audited', 'PR',
             'settlement core partial fill accounting audited', $2::jsonb, 'platform', 0.8, $3::bigint)
     on conflict (label) do nothing`,
    ["00000000-0000-7000-8000-0000000000t0".replace("t0", "a0"),
     JSON.stringify([
       { seq: 1, typeCode: "PROTO.SOL.CORE", domain: "PR", title: "Settlement core with partial-fill accounting", dependsOn: [] },
       { seq: 2, typeCode: "SEC.FUZZ", domain: "SC", title: "Stateful invariant suite against the core", dependsOn: [1] },
       { seq: 3, typeCode: "SEC.AUDIT", domain: "SC", title: "External audit of the core", dependsOn: [2] },
     ]), Date.now()]);
  await hydrateTemplates();

  /* ─── ① WHAT THE MEMBER IS SHOWN ────────────────────────────────────────
     *`price()` is the one function every figure on the Studio comes from —
     `shapes()` calls it to draw, and now `startCut` calls it to store.* */
  const cut = await cutFor(OBJECTIVE);
  if (!cut.ok) {
    console.log(`\n  ⛔ COULD NOT MEASURE — the cutter refused "${OBJECTIVE}": ${cut.says}\n`);
    done(2);
  }
  const shown = price(cut.rows).filter((r) => !r.gap);
  if (!shown.length) { console.log("\n  ⛔ COULD NOT MEASURE — the cut has no postable rows.\n"); done(2); }

  /* ─── ② AGREE IT, THROUGH THE ACTS ──────────────────────────────────────
     ⚑ *The acts read `viewer()`, which needs a request. So the two statements
     they make are driven here in the same order and shape, against the same
     spine — the STORE is what this row is about, and the store is what is
     asserted.* ⛔ **What is NOT simulated is the pricing: `startCut`'s own
     source line is read and required to call `price`, so this gate cannot pass
     a tree where that call is gone.** */
  const { readFileSync } = await import("node:fs");
  const startSrc = readFileSync("src/server/acts/startCut.ts", "utf8");
  const correctSrc = readFileSync("src/server/acts/correctCut.ts", "utf8");
  const pricesOnWrite = /JSON\.stringify\(\s*price\(\s*cut\.rows\s*\)\s*\)/.test(startSrc);
  const pricesOnCorrect = /JSON\.stringify\(\s*price\(\s*out\.rows\s*\)\s*\)/.test(correctSrc);
  if (!pricesOnWrite) findings.push("⛔ `startCut` stores the cutter's raw rows — the price a member agrees to is never written down");
  if (!pricesOnCorrect) findings.push("⛔ `correctCut` stores unpriced rows, so the first correction undoes what `startCut` wrote");

  const id = "00000000-0000-7000-8000-0000000000c1";
  const me = "00000000-0000-7000-8000-0000000000c2";
  await sql(`insert into members (id, label) values ($1::uuid, 'cutprobe') on conflict do nothing`, [me]);
  const stored = pricesOnWrite ? price(cut.rows) : cut.rows;
  await sql(
    `insert into cuts (id, member_id, objective, path, confidence, source, rows, created_at, moved_at)
     values ($1::uuid, $2::uuid, $3::text, $4::text, $5::double precision, $6::text, $7::jsonb, $8::bigint, $8::bigint)`,
    [id, me, OBJECTIVE, cut.path, cut.confidence, cut.from, JSON.stringify(stored), Date.now()]);

  /* the statement `agreeCut` makes, verbatim from its own file */
  const at = Date.now();
  const back = [];
  const rows = JSON.parse((await sql(`select rows::text as r from cuts where id = $1::uuid`, [id]))[0].r);
  let n = 0;
  for (const r of rows) {
    if (r.gap) continue;
    const w = await sql(
      `insert into jobs (id, label, issuer, state, domain, type_code, title, brief,
                         price, timing, upfront, deadline, posted_at, moved_at, transferable)
       select $1::uuid,
              $2::text || '-' || lpad((coalesce(max(substring(j.label from '[0-9]+$')::int), 94) + 7)::text, 4, '0'),
              $3::uuid, 'open', $2::text, $4::text, $5::text, $6::text,
              $7::bigint, $8::text, $9::double precision, $10::bigint, $11::bigint, $11::bigint, false
         from jobs j
        where j.label like $2::text || '-%'
       returning label, price::text as price`,
      [`00000000-0000-7000-8000-00000000${String(100 + n++).padStart(4, "0")}`, r.domain, me, r.typeCode, r.title,
       `Agreed from a cut of "${OBJECTIVE}".`,
       Math.max(0, Math.round(r.openingPrice || 0)), r.timing ?? "on-confirmation",
       Number(r.upfront ?? 0), at + 21 * 86_400_000, at]);
    back.push({ label: w[0].label, held: Number(w[0].price), shown: shown.find((s) => s.seq === r.seq)?.openingPrice ?? 0 });
  }

  /* ─── ③ ⛔ READ THE ROW BACK ─────────────────────────────────────────── */
  for (const r of back) {
    if (r.held !== r.shown)
      findings.push(`⛔ \`${r.label}\` was agreed at £${r.shown.toLocaleString()} and the record holds £${r.held.toLocaleString()}`);
  }
  const zeros = back.filter((r) => r.held === 0);
  const legit = zeros.filter((r) => r.shown === 0);
  if (zeros.length !== legit.length)
    findings.push(`⛔ ${zeros.length - legit.length} agreed job(s) are at zero in the record and were not shown as unpriced`);

  const t = (b) => (b ? "✓" : "✗");
  console.log(`\n  CUT — the price on the screen, and the price in the record\n`);
  console.log(`    ${t(pricesOnWrite)}  ⛔ \`startCut\` prices the rows BEFORE it stores them`);
  console.log(`    ${t(pricesOnCorrect)}  ⛔ and a correction is priced too, so the first one does not undo it`);
  console.log(`    ${t(!back.some((r) => r.held !== r.shown))}  ⛔ every agreed job carries the price the member was shown`);
  for (const r of back.slice(0, 6)) console.log(`       ${r.label}  shown £${r.shown.toLocaleString()}  ·  record £${r.held.toLocaleString()}${r.held === 0 ? "  (unpriced — fewer than three of its type have settled)" : ""}`);
  if (back.length > 6) console.log(`       … and ${back.length - 6} more`);
  console.log(`    ${t(zeros.length === legit.length)}  ⚑ ${legit.length} of ${back.length} are legitimately unpriced, and the screen said so too\n`);
} catch (e) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${e?.message ?? e}\n`);
  done(2);
}

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  done(1);
}
console.log("  A job is posted at the price the member was shown.\n");
done(0);
