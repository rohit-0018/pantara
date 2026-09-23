/* ─── ROUND 23 · G1b · A JOB IS A ROW WITH ATTRIBUTES ───────────────────────

   ⛔ **THE ROW'S CHECKER: "every job's `issuer` and `holder` resolve to a member
   row, counted in BOTH DIRECTIONS. Plus `D2`'s own fail-drive, which has never
   yet run anywhere: insert a job naming a member who does not exist and assert
   THE DATABASE refuses it."**

   ⚑ **`D2` ROUTED 2,847 REFERENCES HERE IN ROUND 21 AND `S21d` NAMED THE DEBT
   SO IT WOULD BE INHERITED RATHER THAN DISCOVERED.** *This is the gate that
   proves they landed.*

   Run with the dev server DOWN:  node scripts/db-jobs.mjs                   */
import "./_ts.mjs";
const { BRICKS } = await import("../src/lib/seed.ts");
const { sql, tx } = await import("../src/lib/db/pg.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* a probe that must be refused, and never changes the record — round 22's
   lesson: if the database ever accepts one, the gate must not be the thing
   that did the damage. */
const ROLLBACK = "__probe_rollback__";
async function probe(fn) {
  try { await tx(async (q) => { await fn(q); throw new Error(ROLLBACK); }); }
  catch (e) {
    const m = String(e?.message ?? e);
    return m.includes(ROLLBACK) ? { accepted: true, said: "" } : { accepted: false, said: m };
  }
  return { accepted: true, said: "" };
}

if (SELFTEST) {
  const [a, b] = await sql(`select id::text as id, label from members order by label limit 2`);
  await sql(`update jobs set issuer = $1 where issuer = $2`, [b.id, a.id]);
  console.log(`\n  SELFTEST — every job issued by ${a.label} re-pointed at ${b.label}.`);
}

/* ─── ① BOTH DIRECTIONS, BECAUSE A COUNT IN ONE CANNOT SEE A SWAP ────────── */
const rows = await sql(`
  select j.label, mi.label as issuer, mh.label as holder, j.state
    from jobs j
    left join members mi on mi.id = j.issuer
    left join members mh on mh.id = j.holder`);
const byLabel = new Map(rows.map((r) => [r.label, r]));
let compared = 0;
for (const b of BRICKS) {
  const r = byLabel.get(b.code);
  if (!r) { findings.push(`${b.code}: in the record, not in the table`); continue; }
  compared += 3;
  if (r.issuer !== b.issuer) findings.push(`${b.code}.issuer: record ${b.issuer} · table ${r.issuer}`);
  if ((r.holder ?? null) !== (b.holder ?? null)) findings.push(`${b.code}.holder: record ${b.holder} · table ${r.holder}`);
  if (r.state !== b.state) findings.push(`${b.code}.state: record ${b.state} · table ${r.state}`);
}
const orphan = rows.filter((r) => !BRICKS.some((b) => b.code === r.label));
if (orphan.length) findings.push(`${orphan.length} job row(s) naming nothing in the record — ${orphan.slice(0, 3).map((r) => r.label).join(", ")}`);
const noIssuer = rows.filter((r) => !r.issuer).length;
if (noIssuer) findings.push(`${noIssuer} job(s) have no issuer — every job is issued by somebody`);

/* ─── ② THE TICKS ARE THE APPROVALS, ONE ROW PER SIDE ────────────────────── */
const ticks = await sql(`select j.label, t.by, m.label as who, t.at
                           from ticks t join jobs j on j.id = t.job_id
                                        join members m on m.id = t.member_id`);
const want = [];
for (const b of BRICKS) {
  if (b.approvals?.issuer) want.push(`${b.code}|issuer|${b.issuer}|${b.approvals.issuer}`);
  if (b.approvals?.holder && b.holder) want.push(`${b.code}|holder|${b.holder}|${b.approvals.holder}`);
}
const got = new Set(ticks.map((t) => `${t.label}|${t.by}|${t.who}|${Number(t.at)}`));
const missing = want.filter((w) => !got.has(w));
if (missing.length) findings.push(`${missing.length} approval(s) in the record with no tick — ${missing[0]}`);
if (ticks.length !== want.length)
  findings.push(`${ticks.length} tick(s) against ${want.length} approval(s) in the record`);

/* ─── ③ D2'S FAIL-DRIVE, WHICH HAS NEVER RUN ANYWHERE UNTIL NOW ──────────── */
const someJob = (await sql(`select id::text as id from jobs limit 1`))[0];
const ghost = await probe((q) =>
  q(`update jobs set issuer = '00000000-0000-7000-8000-ffffffffffff' where id = $1`, [someJob.id]));
if (ghost.accepted) findings.push("⛔ a job naming a member who does not exist was ACCEPTED — the key is not enforced");
/* ⚑ THE REFUSAL IS ASSERTED ON THE CONSTRAINT THAT FIRED, NOT ON THE TABLE IT
   POINTS AT. Postgres names the constraint — `jobs_issuer_fkey` — and does not
   always name the referenced table; a gate that greps for "members" is testing
   the wording rather than the guard. *Round 22's db-likes taught the same
   lesson one table over.* */
else if (!/jobs_issuer/.test(ghost.said)) findings.push(`the refusal does not name the issuer key: ${ghost.said.slice(0, 90)}`);

/* ─── ④ AND NOBODY TICKS TWICE ───────────────────────────────────────────── */
const oneTick = ticks[0];
let refusedTwice = false;
if (oneTick) {
  const dup = await probe(async (q) => {
    const j = (await q(`select id::text as id from jobs where label = $1`, [oneTick.label]))[0];
    const m = (await q(`select id::text as id from members where label = $1`, [oneTick.who]))[0];
    await q(`insert into ticks (job_id, by, member_id, at) values ($1,$2,$3,$4)`, [j.id, oneTick.by, m.id, 1]);
  });
  refusedTwice = !dup.accepted;
  if (dup.accepted) findings.push("a second tick on the same side of the same job was ACCEPTED — one tick per side is not enforced");
}

if (SELFTEST) {
  const caught = findings.some((f) => f.includes(".issuer:"));
  console.log(`  ${caught ? "✓  the both-directions comparison named the changed rows." : "⛔  IT DID NOT NOTICE."}`);
  console.log(`  ⚑ re-run \`node scripts/db-seed.mjs\` — the injury is a real UPDATE.\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  JOBS — ${rows.length} rows · ${compared} field comparisons against the record, both directions`);
console.log(`         ${ticks.length} ticks, one row per side, against ${want.length} approvals in the record`);
console.log(`         ⛔ a job naming a member who does not exist is refused by the DATABASE`);
console.log(`         ⛔ and a second tick on the same side is refused by \`ticks_job_id_by_key\`\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 8).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every job says who issued it, who holds it, what state it is in, and who has ticked.\n");
process.exit(0);
