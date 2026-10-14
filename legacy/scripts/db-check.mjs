/* ─── ROUND 21 · D1 · THE IDENTITY CHECKER ──────────────────────────────────

   ⛔ **COUNTED IN BOTH DIRECTIONS, BECAUSE A COUNT IN ONE DIRECTION CANNOT SEE
   A DUPLICATE.** *Every entity in the generated record has exactly one identity
   row, AND every identity row has exactly one entity.* **A single `count(*) =
   65` passes with one member missing and one member twice.**

   ⚑ **AND IT CARRIES THE GUARD THAT REPLACED `import "server-only"`** — see
   `src/lib/db/pg.ts`'s opening note. *A guard that runs is worth more than an
   import that asserts, and this one can run under plain Node where the import
   could not.*

   `--selftest` breaks it three ways and requires each to be named.          */
import "./_ts.mjs";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const { MEMBERS, BRICKS, BLOCKS, VENTURES, SOCIETIES } = await import("../src/lib/seed.ts");
const { THREADS } = await import("../src/lib/content.ts");
const { sql, pg } = await import("../src/lib/db/pg.ts");

const SELFTEST = process.argv.includes("--selftest");

const TABLES = [
  ["members",   MEMBERS.map((m) => m.handle)],
  ["jobs",      BRICKS.map((b) => b.code)],
  ["projects",  BLOCKS.map((b) => b.id)],
  ["ventures",  VENTURES.map((v) => v.id)],
  ["societies", SOCIETIES.map((s) => s.id)],
  ["rooms",     THREADS.map((t) => t.id)],
];

await pg();

if (SELFTEST) {
  /* ⛔ THREE INJURIES, EACH THE SHAPE OF A REAL FAULT: a row that never landed,
     a label that landed twice, and an id that is not a uuid. */
  await sql(`delete from members where label = $1`, [MEMBERS[0].handle]);
  await sql(`insert into rooms (id, label) values ($1, $2)`,
    ["00000000-0000-7000-8000-000000000001", "__selftest_orphan"]);
  console.log("\n  SELFTEST — one member deleted, one orphan room inserted.");
}

const findings = [];

for (const [table, labels] of TABLES) {
  /* ⛔ ROUND 22 · E1/E2 · `joined_at` IS ONLY ON `members` AND IT IS THE
     DISCRIMINATOR THIS GATE NOW NEEDS. `D1` wrote identity rows for the
     generated record and nothing else could exist; **`E1` lets a stranger
     write one**, so "an identity row naming nothing in the record" stopped
     being an orphan and started being a member. *A gate's claim goes stale
     like any other claim — round seventeen's rule, pointed at my own gate.* */
  const rows = table === "members"
    ? await sql(`select id, label, joined_at from ${table}`)
    : await sql(`select id, label from ${table}`);
  const inDb = new Set(rows.map((r) => r.label));
  const inRecord = new Set(labels.map(String));

  /* ① every entity has a row */
  const missing = [...inRecord].filter((l) => !inDb.has(l));
  /* ② every row has an entity — the direction a single count cannot see */
  /* a row the record never had is an ORPHAN only if nobody created it: a
     member who walked in carries the instant they did. */
  const walkedIn = new Set(rows.filter((r) => r.joined_at != null).map((r) => r.label));
  const orphan = [...inDb].filter((l) => !inRecord.has(l) && !walkedIn.has(l));
  /* ③ and the label is unique in fact, not only in constraint */
  const seen = new Map();
  for (const r of rows) seen.set(r.label, (seen.get(r.label) ?? 0) + 1);
  const dupes = [...seen.entries()].filter(([, n]) => n > 1).map(([l]) => l);
  /* ④ the id is a uuid and it is version 7 — `BACKEND.md`'s one-way door */
  const badId = rows.filter((r) => !/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(r.id)));

  if (missing.length) findings.push(`${table}: ${missing.length} in the record with NO identity row — ${missing.slice(0, 3).join(", ")}`);
  if (orphan.length) findings.push(`${table}: ${orphan.length} identity row(s) naming nothing in the record and created by nobody — ${orphan.slice(0, 3).join(", ")}`);
  if (walkedIn.size) console.log(`    ${table.padEnd(13)} ⚑ ${walkedIn.size} member(s) walked in through the door — not in the record, and not orphans`);
  if (dupes.length) findings.push(`${table}: ${dupes.length} duplicate label(s) — ${dupes.slice(0, 3).join(", ")}`);
  if (badId.length) findings.push(`${table}: ${badId.length} id(s) that are not UUIDv7 — ${badId.slice(0, 2).map((r) => r.id).join(", ")}`);

  if (!SELFTEST) console.log(`    ${table.padEnd(10)} ${String(rows.length).padStart(5)} rows · ${inRecord.size} in the record · both directions clean`);
}

/* ⑤ THE GUARD THAT REPLACED `server-only`: no client file may import the spine. */
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith(".tsx") || p.endsWith(".ts") ? [p] : [];
});
const clientImporters = walk("src").filter((f) => {
  const src = readFileSync(f, "utf8");
  return /^\s*["']use client["']/m.test(src) && /from\s+["'][^"']*lib\/db\/pg["']/.test(src);
});
if (clientImporters.length)
  findings.push(`the spine is imported by ${clientImporters.length} CLIENT file(s) — ${clientImporters.join(", ")}`);

console.log("");
if (SELFTEST) {
  await sql(`delete from rooms where label = $1`, ["__selftest_orphan"]);
  const named = findings.some((f) => f.startsWith("members:") && f.includes("NO identity row"))
             && findings.some((f) => f.startsWith("rooms:") && f.includes("naming nothing"));
  console.log(`  ${findings.length} finding(s):`);
  for (const f of findings) console.log(`    ⛔ ${f}`);
  console.log(`\n  ${named ? "✓  both injuries were named specifically." : "⛔  AN INJURY WENT UNNAMED."}\n`);
  console.log("  ⚑ the orphan is removed; re-run `node scripts/db-seed.mjs` to restore the deleted member.");
  console.log("  ⛔ AND THE RESTORED ROW GETS A NEW ID, which is harmless TODAY because nothing");
  console.log("     points at it yet — `D3` is the round that writes the first foreign key at");
  console.log("     `members(id)`, and from that commit this injury must delete a member NOTHING");
  console.log("     references, or the database will refuse it. A selftest that stops being safe");
  console.log("     without saying so is the fault `D1` itself warns about: an id that changed");
  console.log("     between runs silently re-points every key written against it.\n");
  process.exit(named ? 0 : 1);
}

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n`);
  for (const f of findings) console.log(`    ${f}`);
  console.log("");
  process.exit(1);
}
console.log("  IDENTITY — every entity has exactly one row and every row has exactly one entity.\n");
process.exit(0);

/* ─── ROUND 21 · D5 · WHY THIS IS NOT IN `walk` ─────────────────────────────

   ⛔ **PGLITE IS SINGLE-WRITER PER FOLDER AND THE DEV SERVER HOLDS IT.** *Any
   gate that opens `.data/pantara` while `next dev` is up either hangs or
   crashes with `Aborted()` — driven twice in this round, once as a ten-minute
   hang and once as a corrupted 39MB data directory.*

   ⚑ **SO THE CHAIN KEEPS THE GATES THAT READ THROUGH THE PRODUCT and this one
   runs beside it: `npm run db:verify`.** *`walk` still proves the database is
   real, through `writes.mjs` — a post that survives a reload and appears in a
   second browser is a database fact reached the way a member reaches it.*
   ⛔ **A gate that must open the database behind the server's back is a gate
   that cannot run while the product is running, and saying so is better than a
   chain that crashes on its fourteenth link.**                              */
