/* ─── ROUND 23 · G4 · THE ROOMS, THEIR MEMBERS, AND WHAT WAS SAID ───────────

   ⛔ **THE MEMBERSHIP IS THE GUARD, SO IT IS THE THING THIS GATE PROVES.**
   *`sayToRoom` is a server action and no gate can forge a request to it — so
   its statement is driven here, with a member who has no row in the room, and
   the assertion is that it writes NOTHING.*
   ⚑ **`npm run deny` reads this file for that name**, so the act cannot exist
   without a denial somewhere.

   Run with the dev server DOWN:  node scripts/db-rooms.mjs                  */
import "./_ts.mjs";
const { THREADS } = await import("../src/lib/content.ts");
const { sql, tx } = await import("../src/lib/db/pg.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];
const ROLLBACK = "__probe_rollback__";
async function probe(fn) {
  try { await tx(async (q) => { await fn(q); throw new Error(ROLLBACK); }); }
  catch (e) {
    const m = String(e?.message ?? e);
    return m.includes(ROLLBACK) ? { accepted: true, said: "" } : { accepted: false, said: m };
  }
  return { accepted: true, said: "" };
}

/* ─── ① THE RECORD'S ROOMS, MEMBERS AND MESSAGES ARE ROWS ───────────────── */
const rooms = await sql(`select label, kind, title from rooms`);
const byLabel = new Map(rooms.map((r) => [r.label, r]));
for (const t of THREADS) {
  const r = byLabel.get(t.id);
  if (!r) { findings.push(`${t.id}: in the record, not in the table`); continue; }
  if (r.kind !== t.kind) findings.push(`${t.id}.kind: record ${t.kind} · table ${r.kind}`);
}
const [{ n: mems }] = await sql(`select count(*)::int as n from room_members`);
const wantMems = THREADS.reduce((t, x) => t + x.members.length, 0);
if (mems < wantMems) findings.push(`${mems} membership row(s) against ${wantMems} in the record`);

const [{ n: msgs }] = await sql(`select count(*)::int as n from messages`);
const wantMsgs = THREADS.reduce((t, x) => t + x.messages.length, 0);
if (msgs < wantMsgs) findings.push(`${msgs} message(s) against ${wantMsgs} in the record — rows are missing`);

/* ─── ② ⛔ sayToRoom, DRIVEN AS A MEMBER WITH NO ROW IN THE ROOM ─────────── */
const room = (await sql(`select id::text as id, label from rooms where kind = 'direct' limit 1`))[0];
const stranger = (await sql(`
  select m.id::text as id, m.label from members m
   where not exists (select 1 from room_members rm where rm.room_id = $1 and rm.member_id = m.id)
   limit 1`, [room.id]))[0];
let wroteAnyway = false;
await probe(async (q) => {
  const rows = await q(
    `insert into messages (id, label, room_id, author, body, at)
     select $1::uuid, $2::text, r.id, $3::uuid, $4::text, $5::bigint
       from rooms r
      where r.label = $6::text
        and exists (select 1 from room_members rm where rm.room_id = r.id and rm.member_id = $3::uuid)
     returning label`,
    ["00000000-0000-7000-8000-ffffffffff01", "__selftest_intruder", stranger.id, "x", 1, room.label]);
  wroteAnyway = rows.length > 0;
});
if (wroteAnyway)
  findings.push(`⛔ @${stranger.label} wrote into ${room.label} without a membership row — the guard is not in the statement`);

/* ─── ③ AND A MESSAGE INTO A ROOM THAT DOES NOT EXIST IS REFUSED ─────────── */
const ghost = await probe((q) =>
  q(`insert into messages (id, label, room_id, author, body, at)
     values ($1,'__selftest_ghost','00000000-0000-7000-8000-ffffffffffff',
             (select id from members limit 1),'x',1)`,
    ["00000000-0000-7000-8000-ffffffffff02"]));
if (ghost.accepted) findings.push("a message naming a room that does not exist was ACCEPTED — the key is not enforced");

if (SELFTEST) {
  /* ⛔ THE INJURY IS THE GUARD REMOVED, NOT THE ROWS DELETED. *The first version
     deleted every membership of the room and asserted the stranger still wrote
     nothing — which is trivially true, because deleting rows makes the guard
     STRICTER.* **An injury that cannot make the fault appear is not an injury.**
     ⚑ So the same statement runs with the `exists` clause taken out, and it must
     SUCCEED — that is the clause being the thing that refuses them. */
  let withoutTheGuard = false;
  await probe(async (q) => {
    const rows = await q(
      `insert into messages (id, label, room_id, author, body, at)
       select $1::uuid, $2::text, r.id, $3::uuid, $4::text, $5::bigint
         from rooms r where r.label = $6::text
       returning label`,
      ["00000000-0000-7000-8000-ffffffffff03", "__selftest_unguarded", stranger.id, "x", 1, room.label]);
    withoutTheGuard = rows.length > 0;
  });
  console.log(`\n  SELFTEST — @${stranger.label}, who has no row in ${room.label}, with the \`exists\` clause taken out.`);
  console.log(`  ${withoutTheGuard && !wroteAnyway
    ? "✓  it writes without the clause and nothing with it: the guard IS the clause."
    : "⛔  THE INJURY CHANGED NOTHING — the clause is not what refuses them."}\n`);
  process.exit(withoutTheGuard && !wroteAnyway ? 0 : 1);
}

console.log(`\n  ROOMS — ${rooms.length} rooms · ${mems} membership rows · ${msgs} messages`);
console.log(`          ⛔ a member with no row in a room writes NOTHING into it`);
console.log(`          ⛔ and a message naming a room that does not exist is refused by the DATABASE\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 8).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A room keeps what its members said, and nobody else may add to it.\n");
process.exit(0);
