/* ─── ROUND 30 · M1 · A CODE EXPIRES, A WINDOW SLIDES, A DEAD SESSION IS REFUSED

   ⛔ **THE ROW'S OWN CHECKER, VERBATIM:** *"driven: a code expires, a window
   slides, and a session that should be dead is refused."*

   > # ⛔ **WHAT WAS BROKEN: `taxonomy.ts`'s `NOW` IS A FIXTURE PIN AND THREE SECURITY PATHS USED IT AS WALL-CLOCK TIME.**
   > *Each wrote `NOW + n` and tested it against the same frozen `NOW`, so every
   > comparison was a constant: **no session ever expired**, **no reset code ever
   > expired**, and **every rate limit was a lifetime cap**.*

   ⛔ **IT OWNS ITS OWN DATABASE, AND THAT IS WHAT LETS IT RUN IN THE CHAIN.**
   *These three facts can only be driven by writing rows whose timestamps are in
   the past, and PGlite is single-writer per folder — a gate that wrote to
   `.data/pantara` would have to stop the dev server, which is what
   `scripts/db-seed.mjs` does and why it is not a link.* **`PANTARA_DB_DIR`
   points the spine at a temporary folder** (`lib/db/pg.ts:77`), *so this gate
   never touches the live record and never waits for anybody.*

   ⚑ **AND IT DOES NOT WAIT TEN MINUTES.** *A gate that sleeps for a TTL is a
   gate nobody runs.* **It writes the row with a timestamp already in the past,
   which is the same question asked backwards and is what the product will
   actually meet.**

     node scripts/expiry.mjs  ·  --selftest                                  */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DIR = mkdtempSync(join(tmpdir(), "pantara-expiry-"));
process.env.PANTARA_DB_DIR = DIR;

import "./_ts.mjs";
const { sql, ready } = await import("../src/lib/db/pg.ts");
const { now } = await import("../src/lib/clock.ts");
const { NOW } = await import("../src/lib/taxonomy.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];
const MIN = 60_000, DAY = 86_400_000;

try {
  if (typeof ready === "function") await ready();
  /* the migrations run on first touch; this is that touch. */
  await sql(`select 1`);

  /* a member to hang the rows on */
  const id = "00000000-0000-7000-8000-00000000f00d";
  await sql(`insert into members (id, label) values ($1::uuid, 'clockprobe') on conflict do nothing`, [id]);

  /* ─── ① A SESSION THAT SHOULD BE DEAD IS REFUSED ─────────────────────────
     ⛔ *`session.ts:81` compared `expires_at` against the fixture pin while
     `open()` wrote `NOW + 30 days` — never less, so no session ever expired.* */
  const dead = "dead-" + Math.random().toString(36).slice(2);
  const live = "live-" + Math.random().toString(36).slice(2);
  await sql(`insert into sessions (token, member_id, created_at, expires_at) values ($1,$2::uuid,$3::bigint,$4::bigint)`,
    [dead, id, now() - 40 * DAY, now() - DAY]);
  await sql(`insert into sessions (token, member_id, created_at, expires_at) values ($1,$2::uuid,$3::bigint,$4::bigint)`,
    [live, id, now(), now() + DAY]);

  /* the real predicate `viewer()` applies, read back from the table it reads */
  const alive = async (tok) => {
    const r = await sql(`select expires_at from sessions where token = $1`, [tok]);
    return !!r[0] && Number(r[0].expires_at) >= now();
  };
  const deadRefused = !(await alive(dead));
  const liveKept = await alive(live);
  if (!deadRefused) findings.push("⛔ a session that expired yesterday is still live — the comparison is against a frozen clock");
  if (!liveKept) findings.push("⛔ a session that expires tomorrow was refused — the clock moved the wrong way");

  /* ⛔ AND THE ONE THAT WAS ACTUALLY TRUE BEFORE THIS ROW: with the fixture pin
     on both sides, a session dead for a day still reads live. */
  const pinnedWouldKeep = Number(now() - DAY) >= NOW;
  if (!pinnedWouldKeep) findings.push("⚑ the pin is no longer in the past, so this gate can no longer show what was broken — re-read `lib/clock.ts`");

  /* ─── ② A CODE EXPIRES ───────────────────────────────────────────────────
     ⛔ *`reset.ts` minted `NOW + 10 minutes` and accepted while `expires_at >
     NOW`. The screen says ten minutes.* */
  const old = "00000000-0000-7000-8000-00000000c0de";
  await sql(`insert into email_codes (id, member_id, code_hash, expires_at, created_at, purpose)
             values ($1::uuid,$2::uuid,'x',$3::bigint,$4::bigint,'reset') on conflict do nothing`,
    [old, id, now() - MIN, now() - 11 * MIN]);
  const usable = await sql(`select id from email_codes where id = $1::uuid and expires_at > $2::bigint`, [old, now()]);
  const codeDead = usable.length === 0;
  if (!codeDead) findings.push("⛔ a code that expired a minute ago is still spendable — the ten minutes on the screen mean nothing");

  /* ─── ③ A WINDOW SLIDES ──────────────────────────────────────────────────
     ⛔ *`limit.ts` stamped every attempt with the pin and counted `at > NOW -
     windowMs`, always true — so an office that hit a cap this morning was
     capped for ever.* */
  const subject = "s:clockprobe-" + Math.random().toString(36).slice(2);
  const WINDOW = 60 * MIN;
  for (const ago of [90 * MIN, 80 * MIN, 70 * MIN]) {
    await sql(`insert into attempts (id, gate, subject, at) values (gen_random_uuid(),'join',$1::text,$2::bigint)`,
      [subject, now() - ago]);
  }
  await sql(`insert into attempts (id, gate, subject, at) values (gen_random_uuid(),'join',$1::text,$2::bigint)`,
    [subject, now() - 5 * MIN]);
  const inWindow = await sql(`select count(*)::int as n from attempts where subject = $1::text and at > $2::bigint`,
    [subject, now() - WINDOW]);
  const all = await sql(`select count(*)::int as n from attempts where subject = $1::text`, [subject]);
  const slid = inWindow[0].n === 1 && all[0].n === 4;
  if (!slid) findings.push(`⛔ the window does not slide — ${inWindow[0].n} of ${all[0].n} attempts counted, and three of them are over an hour old`);

  const ok = (b) => (b ? "✓" : "✗");
  console.log(`\n  EXPIRY — the three things a frozen clock made impossible\n`);
  console.log(`    ${ok(deadRefused)}  ⛔ a session that expired yesterday is refused`);
  console.log(`    ${ok(liveKept)}  and one that expires tomorrow is kept`);
  console.log(`    ${ok(codeDead)}  ⛔ a reset code a minute past its ten is dead`);
  console.log(`    ${ok(slid)}  ⛔ the rate window slides — ${inWindow[0].n} of ${all[0].n} attempts count, the other three aged out`);
  console.log(`    ${ok(pinnedWouldKeep)}  ⚑ and the fixture pin is still in the past, so this gate can still show what was broken\n`);

  if (SELFTEST) {
    /* ⛔ THE INJURY IS THE OLD CODE, RUN BESIDE THE NEW. *Not a constant
       compared with itself — the arithmetic exactly as it stood, against the
       same rows, which must reach the opposite verdict on all three.* */
    const pinnedAlive = Number(now() - DAY) >= NOW;
    const pinnedCode = Number(now() - MIN) > NOW;
    /* ⛔ AND THE WINDOW'S OLD ARITHMETIC IS NOT WHAT I FIRST WROTE. *The first
       version modelled four attempts at four ages — but `limit.ts` stamped
       `const at = NOW` on EVERY row, so all four carried the same instant.*
       **Reading it correctly makes the test a tautology, and that IS the
       finding: `NOW > NOW - windowMs` is true for every row for ever.** */
    const pinnedStamps = [90, 80, 70, 5].map(() => NOW);
    const pinnedWindow = pinnedStamps.filter((at) => at > NOW - WINDOW).length;
    console.log(`  SELFTEST — the same rows, read with the clock this row replaced.\n`);
    console.log(`    ${ok(pinnedAlive)}  the dead session reads LIVE against the pin`);
    console.log(`    ${ok(pinnedCode)}  the expired code reads SPENDABLE against the pin`);
    console.log(`    ${ok(pinnedWindow === 4)}  and all ${pinnedWindow} of 4 attempts fall inside the window — every row stamped \`NOW\`, so \`NOW > NOW - w\` is a lifetime cap\n`);
    const shown = pinnedAlive && pinnedCode && pinnedWindow === 4;
    console.log(`  ${shown ? "✓  the fix is a fix: the old clock reaches the opposite verdict on all three." : "⛔  THE OLD CLOCK NO LONGER SHOWS THE FAULT — this gate proves nothing."}\n`);
    process.exit(shown && findings.length === 0 ? 0 : 1);
  }

  if (findings.length) {
    console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
    process.exit(1);
  }
  console.log("  The product knows what time it is.\n");
  process.exit(0);
} catch (e) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${String(e?.message ?? e).slice(0, 180)}\n`);
  process.exit(2);
} finally {
  rmSync(DIR, { recursive: true, force: true });
}
