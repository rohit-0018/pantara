/* ─── ROUND 21 · D1 · SEED THE IDENTITY ROWS ────────────────────────────────

   ⛔ **IDENTITY AND NOTHING ELSE.** Every member, job, project, venture, society
   and room in the generated record gets one permanent id and the label it is
   known by today. **No attribute moves.**

   ⚑ **UUIDv7 IS MINTED HERE, IN JAVASCRIPT, AND THAT IS AN ENGINEERING CALL
   RATHER THAN A PREFERENCE.** `arch/BACKEND.md` rules UUIDv7 — 128-bit,
   time-ordered — and Postgres only grows `uuidv7()` natively at 18.
   `gen_random_uuid()` is v4 and is not time-ordered. **So minting it in the
   seeder is the only answer that is the same on PGlite today and on Neon
   later**, which is the whole point of the column being a `uuid` rather than
   a `text`.

   ⛔ **AND IT IS SAFE TO RUN TWICE, WHICH THE ROW REQUIRES.** The upsert is on
   the LABEL, so a second run finds every row already there and mints nothing —
   *an id that changed between runs would silently re-point every foreign key
   written against it.*                                                       */
import "./_ts.mjs";
import { randomUUID } from "node:crypto";

const { MEMBERS, BRICKS, BLOCKS, VENTURES, SOCIETIES } = await import("../src/lib/seed.ts");
const { THREADS } = await import("../src/lib/content.ts");
const { sql, pg } = await import("../src/lib/db/pg.ts");

/** ⛔ UUIDv7: 48 bits of millisecond time, 4 bits of version, 74 of randomness.
 *  Built from a v4 rather than from scratch, so the randomness is the
 *  platform's and only the layout is ours. */
function uuidv7(ms) {
  const t = BigInt(ms).toString(16).padStart(12, "0");
  const r = randomUUID().replace(/-/g, "");
  /* time-high | time-low | version 7 | variant 10 | the rest random */
  const hex = t + "7" + r.slice(13, 16) + ((parseInt(r[16], 16) & 0x3 | 0x8).toString(16)) + r.slice(17);
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}

/* ⚑ THE TIME COMPONENT IS THE RECORD'S OWN, NOT THE WALL CLOCK. Round twenty
   cost an hour to exactly this: `taxonomy.ts`'s NOW is pinned and `Date.now()`
   disagrees with the product by the age of the pin. A time-ordered id whose
   order is the seeder's run time rather than the record's is a sort key that
   lies about the record it describes. */
const { NOW } = await import("../src/lib/taxonomy.ts");
let tick = 0;
const nextId = () => uuidv7(NOW + (tick++));

const TABLES = [
  ["members",   MEMBERS.map((m) => m.handle)],
  ["jobs",      BRICKS.map((b) => b.code)],
  ["projects",  BLOCKS.map((b) => b.id)],
  ["ventures",  VENTURES.map((v) => v.id)],
  ["societies", SOCIETIES.map((s) => s.id)],
  ["rooms",     THREADS.map((t) => t.id)],
];

await pg();   /* boots and runs the migrations */

console.log("\n  SEED — identity rows only. No attribute moves.\n");
for (const [table, labels] of TABLES) {
  const before = (await sql(`select count(*)::int as n from ${table}`))[0].n;
  for (const label of labels) {
    /* ⛔ ON CONFLICT DO NOTHING, keyed on the LABEL — a re-run must not mint a
       new id for a thing that already has one. */
    await sql(`insert into ${table} (id, label) values ($1, $2)
               on conflict (label) do nothing`, [nextId(), String(label)]);
  }
  const after = (await sql(`select count(*)::int as n from ${table}`))[0].n;
  console.log(`    ${table.padEnd(10)} ${String(after).padStart(5)} rows  ${after - before ? `(+${after - before})` : "(unchanged)"}`);
}
console.log("");
process.exit(0);
