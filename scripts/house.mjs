/* ─── ROUND 29 · N2 · WHO RUNS PANTARA IS A VALUE, NOT A CONTROL ────────────

   ⛔ **`0025_tier.sql` GAVE `tier` A COLUMN. THIS SETS IT, AND IT IS
   DELIBERATELY NOT A PRODUCT ACT.**

   > **`BRIEF-29`'s cut `N5` puts the question to the founder: does issuing
   > invitations stay something a member can BUY at £320 a month, or become
   > Pantara's own control that no money opens? It is on the queue as `M-LOCK`,
   > BLOCKED.**

   *A control in the product for granting `house` would answer that question by
   building it, which is a forgery — `CLAUDE.md`: "you never rule on a BLOCKED
   item".* **So this is a spanner, run by whoever has the machine, and it says
   so.** ⚑ *The day he rules, the row that implements his answer deletes or keeps
   this; nothing here is built to be deleted by it.*

   ⛔ **THE RECORD ALREADY LEANS ONE WAY AND THAT IS EVIDENCE FOR HIM RATHER
   THAN A DECISION HERE: `house` is true of ONE member out of 65, and it is
   `pantara` itself.**

   ⛔ **STOP THE DEV SERVER FIRST — PGlite IS SINGLE-WRITER PER FOLDER.**
   *`scripts/db-seed.mjs` carries the same warning and the same reason.*

     npm run house -- <handle> [standard|operator|house]                     */
/* ⚑ `_ts.mjs` FIRST — it is what lets a script import the spine's TypeScript,
   and `db-seed.mjs` opens with the same line for the same reason. */
import "./_ts.mjs";
const { sql } = await import("../src/lib/db/pg.ts");

const [, , handle, wanted = "house"] = process.argv;
const TIERS = ["standard", "operator", "house"];

if (!handle) {
  console.log("\n  usage:  npm run house -- <handle> [standard|operator|house]\n");
  console.log("  ⛔ Stop the dev server first: PGlite is single-writer per folder.\n");
  process.exit(2);
}
if (!TIERS.includes(wanted)) {
  console.log(`\n  ⛔ ${wanted} is not a tier. The column's own check constraint allows ${TIERS.join(", ")}.\n`);
  process.exit(2);
}

const rows = await sql(
  `update members set tier = $1 where label = $2 returning label, tier`,
  [wanted, handle]).catch((e) => { console.log(`\n  ⛔ ${e.message}\n`); process.exit(1); });

if (!rows.length) {
  console.log(`\n  ⛔ no member is called @${handle}. Nothing was written.\n`);
  process.exit(1);
}

/* ⛔ AND IT SAYS WHAT THE WHOLE TABLE NOW HOLDS, not just what it wrote. *A
   tool that grants the top tier and reports one row cannot tell you that you
   have just made the fourth house account by accident.* */
const census = await sql(`select tier, count(*)::int as n from members group by tier order by n desc`);
console.log(`\n  HOUSE — @${rows[0].label} is now ${rows[0].tier}\n`);
for (const r of census) console.log(`    ${String(r.tier).padEnd(10)} ${String(r.n).padStart(5)}`);
console.log(`\n  ⚑ Who may issue invitations is ${census.find((r) => r.tier === "house")?.n ?? 0} account(s). Restart the dev server to see it.\n`);
process.exit(0);
