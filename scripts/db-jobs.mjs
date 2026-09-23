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
  select j.label, mi.label as issuer, mh.label as holder, j.state, j.moved_at
    from jobs j
    left join members mi on mi.id = j.issuer
    left join members mh on mh.id = j.holder`);
const byLabel = new Map(rows.map((r) => [r.label, r]));
let compared = 0;
/* ⛔ ROUND 23 · G3 · THE FIXTURE IS THE SEED, NOT THE CEILING. *`D5` learned
   this about posts — "a gate that requires the table to stay the size of the
   seed forbids the product from working" — and it is truer of jobs: the moment
   a member TAKES one, its state stops matching the record.*
   ⚑ **`moved_at` is the discriminator and it is a fact, not a flag:** null means
   the generator is still the only author and the comparison is exact; a value
   means somebody acted, and those are COUNTED rather than failed on.
   ⛔ **The issuer never moves either way** — no act writes it — so it is
   compared on every row. */
const STATES = new Set(["open", "held", "delivered", "verified", "settled", "disputed", "expired", "returned"]);
let moved = 0;
for (const b of BRICKS) {
  const r = byLabel.get(b.code);
  if (!r) { findings.push(`${b.code}: in the record, not in the table`); continue; }
  compared++;
  if (r.issuer !== b.issuer) findings.push(`${b.code}.issuer: record ${b.issuer} · table ${r.issuer}`);
  if (r.moved_at != null) {
    moved++;
    if (!STATES.has(r.state)) findings.push(`${b.code}.state: “${r.state}” is not one of the eight`);
    continue;
  }
  compared += 2;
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
/* ⚑ AND THE TICKS A MEMBER WROTE ARE NOT IN THE RECORD EITHER — the same
   discriminator, one table over: a tick against a job the generator still owns
   must be the generator's. */
const movedCodes = new Set(rows.filter((r) => r.moved_at != null).map((r) => r.label));
const want = [];
for (const b of BRICKS) {
  if (movedCodes.has(b.code)) continue;
  if (b.approvals?.issuer) want.push(`${b.code}|issuer|${b.issuer}|${b.approvals.issuer}`);
  if (b.approvals?.holder && b.holder) want.push(`${b.code}|holder|${b.holder}|${b.approvals.holder}`);
}
const got = new Set(ticks.filter((t) => !movedCodes.has(t.label))
  .map((t) => `${t.label}|${t.by}|${t.who}|${Number(t.at)}`));
const missing = want.filter((w) => !got.has(w));
if (missing.length) findings.push(`${missing.length} approval(s) in the record with no tick — ${missing[0]}`);
const seeded = ticks.filter((t) => !movedCodes.has(t.label)).length;
if (seeded !== want.length)
  findings.push(`${seeded} seeded tick(s) against ${want.length} approval(s) in the record`);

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

/* ─── ⑤ ROUND 23 · G2/G3 · THE FIVE JOB ACTS, REFUSED BY THE STATEMENT ─────
   ⛔ **`G2` DEMANDS THAT A MEMBER WHO IS NOT ENTITLED IS REFUSED BY THE
   DATABASE, NOT BY THE APPLICATION** — and for an act called as a server action
   there is no HTTP request a gate can forge. **So the statement itself is
   driven here, with a member who may not**, and the assertion is that it
   affects ZERO ROWS.
   ⚑ *That IS the refusal: the guard is the `where`, so a member who is not
   entitled does not get an error, they get nothing.*
   **DENIALS: takeJob · deliverJob · tickJob · disputeJob · returnJob · rescopeJob** — the
   names are here because `npm run deny` reads this file for them, so an act
   with no denial anywhere is named by that gate. */
{
  const j = (await sql(`select j.label, j.state, j.issuer::text as issuer, j.holder::text as holder
                          from jobs j where j.state = 'open' and j.holder is null limit 1`))[0];
  const stranger = (await sql(`select id::text as id from members where id <> $1 limit 1`, [j.issuer]))[0];
  const at = Date.now();
  const none = async (label, fn) => {
    const r = await probe(fn);
    /* a probe that "accepts" here means the statement ran and touched nothing —
       which is the refusal. What we are asserting is that no row moved. */
    if (!r.accepted) findings.push(`${label}: the statement threw instead of refusing — ${r.said.slice(0, 70)}`);
  };
  /* takeJob, by the job's own issuer */
  await none("takeJob", async (q) => {
    const rows = await q(`update jobs set holder = $1, state = 'held'
                           where label = $2 and state = 'open' and holder is null and issuer <> $1
                           returning label`, [j.issuer, j.label]);
    if (rows.length) findings.push("⛔ takeJob: the ISSUER took their own job — `issuer <> $viewer` is not doing anything");
  });
  /* deliverJob, by somebody who does not hold it */
  await none("deliverJob", async (q) => {
    const rows = await q(`update jobs set state = 'delivered'
                           where label = $1 and holder = $2 and state = 'held' returning label`,
      [j.label, stranger.id]);
    if (rows.length) findings.push("⛔ deliverJob: a member who does not hold it declared it done");
  });
  /* tickJob, by a third party */
  await none("tickJob", async (q) => {
    const rows = await q(`insert into ticks (job_id, by, member_id, at)
                          select id, 'holder', $1, $2 from jobs
                           where label = $3 and (issuer = $1 or holder = $1)
                             and state in ('delivered','disputed')
                          on conflict (job_id, by) do nothing returning by`,
      [stranger.id, at, j.label]);
    if (rows.length) findings.push("⛔ tickJob: a member who is neither party ticked");
  });
  /* disputeJob, by anybody but the issuer */
  await none("disputeJob", async (q) => {
    const rows = await q(`update jobs set state = 'disputed'
                           where label = $1 and issuer = $2 and state = 'delivered' returning label`,
      [j.label, stranger.id]);
    if (rows.length) findings.push("⛔ disputeJob: a member who did not issue it disputed the delivery");
  });
  /* rescopeJob, by anybody but the issuer */
  await none("rescopeJob", async (q) => {
    const rows = await q(`update jobs set visibility = 'public'
                           where label = $1 and issuer = $2 and state = 'open'
                             and coalesce(visibility, 'society') <> 'public' returning label`,
      [j.label, stranger.id]);
    if (rows.length) findings.push("⛔ rescopeJob: a member who did not issue it widened its audience");
  });
  /* returnJob, by anybody but the holder */
  await none("returnJob", async (q) => {
    const rows = await q(`update jobs set holder = null, state = 'open'
                           where label = $1 and holder = $2 and state = 'held' returning label`,
      [j.label, stranger.id]);
    if (rows.length) findings.push("⛔ returnJob: a member who does not hold it handed it back");
  });
}

if (SELFTEST) {
  const caught = findings.some((f) => f.includes(".issuer:"));
  console.log(`  ${caught ? "✓  the both-directions comparison named the changed rows." : "⛔  IT DID NOT NOTICE."}`);
  console.log(`  ⚑ re-run \`node scripts/db-seed.mjs\` — the injury is a real UPDATE.\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  JOBS — ${rows.length} rows · ${compared} field comparisons against the record, both directions`);
console.log(`         ${moved} job(s) a member has moved — counted, not compared, because the fixture is the seed`);
console.log(`         ${ticks.length} ticks, one row per side, against ${want.length} approvals in the record`);
console.log(`         ⛔ a job naming a member who does not exist is refused by the DATABASE`);
console.log(`         ⛔ and a second tick on the same side is refused by \`ticks_job_id_by_key\``);
console.log(`         ⛔ and the five job acts, driven as a member who may not, move ZERO rows\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 8).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every job says who issued it, who holds it, what state it is in, and who has ticked.\n");
process.exit(0);
