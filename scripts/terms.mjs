/* ─── ROUND 36 · N1 · THE STORED TEMPLATES GET THE WORDS THE TRADE USES ─────

   > # ⛔ **THE LIBRARY IS A TABLE, AND `starters.ts` IS ONLY ITS SEED.**
   > *`scripts/db-seed.mjs` writes the five with `on conflict (label) do nothing`
   > — correct, because an operator's edits must never be overwritten by a
   > re-seed — so **adding terms to `starters.ts` reaches nothing that is already
   > stored**. Driven: the matcher scored the new sentences correctly in process
   > and the running product refused every one of them.*

   ⛔ **SO THIS IS A SPANNER, LIKE `cutprice` AND `house`, AND IT SAYS WHAT IT
   TOUCHED.** *It adds the missing terms to the rows `source = 'platform'` wrote
   and leaves every operator-written row alone — `source` is the column that
   says whose row it is, and `0013_cuts.sql` put it there for exactly this.*

   ⚑ **THE SERVER MUST BE STOPPED** — *PGlite is single-writer per folder.*

     node scripts/terms.mjs --dry  ·  node scripts/terms.mjs                */
import "./_ts.mjs";
const DRY = process.argv.includes("--dry");
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { STARTERS } = await import("../src/lib/cut/starters.ts");

if (typeof ready === "function") await ready();
await sql(`select 1`);

const rows = await sql(`select label, matches, source from templates order by label`);
console.log(`\n  TERMS — ${rows.length} template(s) in the library\n`);

let moved = 0;
for (const t of STARTERS) {
  const row = rows.find((r) => r.label === t.label);
  if (!row) { console.log(`    —  ${t.label} is not in the library; \`npm run db-seed\` writes it`); continue; }
  if (row.source !== "platform") { console.log(`    ⚑  ${t.label} was written by ${row.source} — left alone`); continue; }
  const have = new Set(String(row.matches).split(/\s+/).filter(Boolean));
  const add = t.matches.filter((m) => !have.has(m));
  if (!add.length) { console.log(`    ✓  ${t.label} already has all ${t.matches.length} terms`); continue; }
  console.log(`    +  ${t.label}  ${add.length} new: ${add.join(" ")}`);
  moved++;
  if (!DRY) {
    /* ⚑ THE UNION, NOT A REPLACEMENT. *A term an operator added by hand is not
       in `starters.ts` and must survive this.* */
    await sql(`update templates set matches = $1 where label = $2 and source = 'platform'`,
      [[...have, ...add].join(" "), t.label]);
  }
}
console.log(DRY ? `\n  --dry: ${moved} row(s) would change.\n` : `\n  ${moved} row(s) now carry the words the trade uses.\n`);
process.exit(0);
