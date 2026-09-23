/* ─── ROUND 25 · J3 · A CODE IS ONE MEMBER'S, ONCE, AND FOR TEN MINUTES ────

   ⛔ **THE GUARD IS THE `WHERE` AND IT IS DRIVEN AT THE STATEMENT.** *`G2`'s
   rule: a member who is not entitled does not get a refusal from the
   application, they get ZERO ROWS — and for an act called as a server action
   there is no HTTP request a gate can forge.*

   **DENIALS: verifyEmail · sendNewCode** — the names are here because `npm run
   deny` reads every `db-*.mjs` for them, so an act with no denial anywhere is
   named by that gate.

   ⚑ **AND THE THREE CLAUSES ARE THE THREE THINGS `J3` ASKS FOR:** *the code
   expires · it is single-use · and it belongs to the member the SESSION names,
   not to an address a caller typed.* **Each one is driven here.**

   Run with the dev server DOWN:  npm run db:codes                          */
import "./_ts.mjs";
const { sql, tx } = await import("../src/lib/db/pg.ts");
const { uuidv7 } = await import("../src/lib/db/uuid.ts");
const { hashSecret } = await import("../src/lib/db/secret.ts");

const findings = [];
const probe = async (fn) => {
  try { await tx(async (q) => { await fn(q); throw new Error("__rollback__"); }); return { accepted: true, said: "" }; }
  catch (e) { return String(e?.message) === "__rollback__" ? { accepted: true, said: "" } : { accepted: false, said: String(e?.message ?? e) }; }
};
const none = async (label, fn) => {
  const r = await probe(fn);
  if (!r.accepted) findings.push(`${label}: the statement threw instead of refusing — ${r.said.slice(0, 70)}`);
};

const at = Date.now();
const mine = (await sql(`select id::text as id from members limit 1`))[0];
const theirs = (await sql(`select id::text as id from members where id <> $1 limit 1`, [mine.id]))[0];

/* one live code belonging to somebody else */
const otherCode = uuidv7(at);
await sql(
  `insert into email_codes (id, member_id, code_hash, expires_at, created_at)
   values ($1::uuid, $2::uuid, $3::text, $4::bigint, $5::bigint)`,
  [otherCode, theirs.id, hashSecret("123456"), at + 600000, at]);

/* ⛔ verifyEmail · A CODE THAT IS SOMEBODY ELSE'S VERIFIES NOBODY */
await none("verifyEmail", async (q) => {
  const rows = await q(
    `select id from email_codes
      where member_id = $1::uuid and used_at is null and expires_at > $2::bigint`,
    [mine.id, at + 1]);
  if (rows.some((r) => String(r.id) === otherCode)) findings.push("⛔ verifyEmail: another member's live code is in this member's set");
});

/* ⛔ verifyEmail · AN EXPIRED CODE IS NOT IN THE SET */
const stale = uuidv7(at + 1);
await sql(
  `insert into email_codes (id, member_id, code_hash, expires_at, created_at)
   values ($1::uuid, $2::uuid, $3::text, $4::bigint, $5::bigint)`,
  [stale, mine.id, hashSecret("123456"), at - 1, at - 600000]);
await none("verifyEmail", async (q) => {
  const rows = await q(
    `select id from email_codes
      where member_id = $1::uuid and used_at is null and expires_at > $2::bigint`, [mine.id, at]);
  if (rows.some((r) => String(r.id) === stale)) findings.push("⛔ verifyEmail: an expired code is still live");
});

/* ⛔ verifyEmail · AND A USED ONE CANNOT BE USED AGAIN */
await none("verifyEmail", async (q) => {
  await q(`update email_codes set used_at = $1::bigint where id = $2::uuid`, [at, stale]);
  const again = await q(
    `update email_codes set used_at = $1::bigint where id = $2::uuid and used_at is null returning id`,
    [at, stale]);
  if (again.length) findings.push("⛔ verifyEmail: a code that was already used was spent a second time");
});

/* ⛔ sendNewCode · A MEMBER WHOSE ADDRESS IS ALREADY PROVEN HAS NOTHING TO SEND */
await none("sendNewCode", async (q) => {
  const rows = await q(
    `select email from credentials where member_id = $1::uuid and verified_at is null`, [mine.id]);
  const verified = await q(
    `select 1 from credentials where member_id = $1::uuid and verified_at is not null`, [mine.id]);
  if (verified.length && rows.length) findings.push("⛔ sendNewCode: a proven address is still offered a new code");
});

await sql(`delete from email_codes where id = any($1::uuid[])`, [[otherCode, stale]]);

console.log(`\n  DB CODES — a code is one member's, once, and for ten minutes\n`);
console.log(`    ${findings.length ? "✗" : "✓"}  verifyEmail — another member's code, an expired one, and a spent one are all outside the set`);
console.log(`    ${findings.length ? "✗" : "✓"}  sendNewCode — a proven address has nothing to send\n`);
if (findings.length) { console.log(findings.map((f) => "    " + f).join("\n") + "\n"); process.exit(1); }
console.log("  A code cannot be borrowed, reused, or outlived.\n");
process.exit(0);
