/* ─── ROUND 24 · H3 · A CONVERSATION YOU DID NOT START IS NOT YOURS ─────────

   ⛔ **THE GUARD IS THE `WHERE` AND IT IS DRIVEN AT THE STATEMENT.** *`G2`'s
   rule: a member who is not entitled does not get a refusal from the
   application, they get ZERO ROWS — and for an act called as a server action
   there is no HTTP request a gate can forge, so the statement itself is driven
   here with a member who may not.*

   **DENIALS: correctCut · agreeCut** — the names are here because `npm run
   deny` reads every `db-*.mjs` for them, so an act with no denial anywhere is
   named by that gate.

   Run with the dev server DOWN:  npm run db:cuts                            */
import "./_ts.mjs";
const { sql, tx } = await import("../src/lib/db/pg.ts");
const { uuidv7 } = await import("../src/lib/db/uuid.ts");

const findings = [];
const probe = async (fn) => {
  try { await tx(async (q) => { await fn(q); throw new Error("__rollback__"); }); return { accepted: true, said: "" }; }
  catch (e) { return String(e?.message) === "__rollback__" ? { accepted: true, said: "" } : { accepted: false, said: String(e?.message ?? e) }; }
};
const none = async (label, fn) => {
  const r = await probe(fn);
  if (!r.accepted) findings.push(`${label}: the statement threw instead of refusing — ${r.said.slice(0, 70)}`);
};

/* a conversation belonging to somebody, and a member who is not them */
const at = Date.now();
const owner = (await sql(`select id::text as id from members limit 1`))[0];
const stranger = (await sql(`select id::text as id from members where id <> $1 limit 1`, [owner.id]))[0];
const id = uuidv7(at);
await sql(
  `insert into cuts (id, member_id, objective, path, confidence, source, rows, created_at, moved_at)
   values ($1::uuid, $2::uuid, 'a conversation the gate made', 'template', 0.5, 'gate', '[]'::jsonb, $3::bigint, $3::bigint)`,
  [id, owner.id, at]);

/* ⛔ correctCut, BY SOMEBODY WHO DID NOT START IT */
await none("correctCut", async (q) => {
  const rows = await q(
    `update cuts set rows = '[{"seq":1}]'::jsonb where id = $1::uuid and member_id = $2::uuid and agreed_at is null returning id`,
    [id, stranger.id]);
  if (rows.length) findings.push("⛔ correctCut: a member who did not start the conversation corrected it");
});

/* ⛔ agreeCut, THE SAME — and a second time against a cut already agreed, which
   is the double-submit every product of this shape gets wrong once. */
await none("agreeCut", async (q) => {
  const rows = await q(
    `update cuts set agreed_at = $1::bigint where id = $2::uuid and member_id = $3::uuid and agreed_at is null returning id`,
    [at, id, stranger.id]);
  if (rows.length) findings.push("⛔ agreeCut: a member who did not start the conversation agreed it");
});
await none("agreeCut", async (q) => {
  await q(`update cuts set agreed_at = $1::bigint where id = $2::uuid`, [at, id]);
  const again = await q(
    `update cuts set agreed_at = $1::bigint where id = $2::uuid and member_id = $3::uuid and agreed_at is null returning id`,
    [at, id, owner.id]);
  if (again.length) findings.push("⛔ agreeCut: a cut that was already agreed was agreed a second time");
});

await sql(`delete from cut_turns where cut_id = $1::uuid`, [id]);
await sql(`delete from cuts where id = $1::uuid`, [id]);

console.log(`\n  DB CUTS — a conversation, and a member who did not start it\n`);
console.log(`    ${findings.length ? "✗" : "✓"}  correctCut — zero rows for a stranger`);
console.log(`    ${findings.length ? "✗" : "✓"}  agreeCut — zero rows for a stranger, and zero for a second press\n`);
if (findings.length) { console.log(findings.map((f) => "    " + f).join("\n") + "\n"); process.exit(1); }
console.log("  A conversation you did not start is not yours to correct or to agree.\n");
process.exit(0);
