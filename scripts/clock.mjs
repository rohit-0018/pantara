/* ─── ROUND 21 · D8 · A REAL POST READS ITS REAL AGE ────────────────────────

   ⛔ **THE DEFECT WAS INVISIBLE, WHICH IS THE ONLY ONE IN THIS ROUND THAT WAS.**
   `fmt.ts`'s `ago()` measured against `NOW`, a constant frozen at 2026-09-12.
   **Every real timestamp is in its future, so every branch collapsed and the
   function floored at one minute** — a post written now read `1m`, a post
   written thirty days from now read `1m`, and it would have read `1m` for the
   rest of its life with nothing ever looking broken enough to investigate.

   ⛔ **AND THE LAW IT PULLS AGAINST IS NOT WEAKENED: a figure ABOUT THE FIXTURE
   still reads `NOW`, and this gate asserts both readings of every case.** *The
   fixture's reading is unchanged; the present's reading is new; and the
   difference between them is exactly the age of the pin.*

     node scripts/clock.mjs            ·  node scripts/clock.mjs --selftest   */
import "./_ts.mjs";
const { ago, present } = await import("../src/lib/fmt.ts");
const { NOW, DAY } = await import("../src/lib/taxonomy.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* ⛔ THE PINNED READING, KEPT HERE AS THE THING BEING REPLACED. This is `ago()`
   exactly as it stood before this row, and it is what "driven to fail first"
   means for a defect whose fix cannot be un-applied: the gate carries the old
   answer and prints it beside the new one. */
const pinned = (ms) => {
  const d = Math.round((NOW - ms) / DAY);
  if (d <= 0) {
    const h = Math.round((NOW - ms) / 3600_000);
    if (h <= 0) return `${Math.max(1, Math.round((NOW - ms) / 60_000))}m`;
    return `${h}h`;
  }
  if (d < 7) return `${d}d`;
  if (d < 56) return `${Math.round(d / 7)}w`;
  if (d < 365) return `${Math.round(d / 30)}mo`;
  return `${(d / 365).toFixed(1)}y`;
};

const CASES = [
  ["a minute", 60_000, "1m"],
  ["an hour", 3_600_000, "1h"],
  ["a day", DAY, "1d"],
  ["a week", 7 * DAY, "1w"],
  ["a year", 365 * DAY, "1.0y"],
];

const now = present();
const drift = (now - NOW) / DAY;
const rows = [];
for (const [name, age, want] of CASES) {
  /* ① A REAL ROW — written against the wall clock, read against the present. */
  const realAt = now - age;
  const real = ago(realAt, now);
  if (real !== want) findings.push(`a real row ${name} old reads "${real}", not "${want}"`);

  /* ② A SEEDED ROW — written against the pin, read as the fixture. Unchanged. */
  const seedAt = NOW - age;
  const seeded = ago(seedAt, NOW);
  if (seeded !== want) findings.push(`a seeded row ${name} old reads "${seeded}" as the fixture, not "${want}"`);

  /* ③ AND THE SAME SEEDED ROW READ AGAINST THE PRESENT — it MOVES, by the pin's
        age, and that is the intended consequence rather than a fault. */
  const moved = ago(seedAt, now);
  if (moved === seeded && age < 300 * DAY)
    findings.push(`a seeded row ${name} old reads the same against the present as against the pin — the pin is ${drift.toFixed(1)} days behind, so it must move`);

  rows.push({ name, want, real, seeded, moved, was: pinned(realAt) });
}

/* ⛔ THE FAIL-FIRST, AND IT IS STILL RUNNABLE: what the OLD reading returns for
   the same five real rows. Four of the five collapse to "1m". */
const collapsed = rows.filter((r) => r.was === "1m").length;
if (collapsed < 4)
  findings.push(`the pinned reading collapsed ${collapsed} of 5 real rows to "1m" — the row's own measurement said four`);

if (SELFTEST) {
  /* the gate driven to fail: hand the new reader the OLD clock and watch every
     real case break, which is what the product did until this row. */
  const broken = CASES.filter(([, age, want]) => ago(now - age, NOW) !== want).length;
  console.log(`\n  SELFTEST — the present replaced by the pin, which is the build before this row.`);
  console.log(`  ${broken >= 4 ? `✓  ${broken} of 5 real cases fail, as they did.` : "⛔  THEY PASSED — the assertion is reading nothing."}\n`);
  process.exit(broken >= 4 ? 0 : 1);
}

console.log(`\n  THE CLOCK — the pin is ${drift.toFixed(1)} days behind the present\n`);
console.log(`    age        a real row   as the fixture   the seeded row, read today   the OLD reading`);
for (const r of rows)
  console.log(`    ${r.name.padEnd(10)} ${r.real.padEnd(12)} ${r.seeded.padEnd(16)} ${r.moved.padEnd(28)} ${r.was}`);
console.log(`\n    ⛔ ${collapsed} of 5 real rows read "1m" before this row — that is the defect, still runnable.`);
console.log(`    ⚑ the fixture's own reading is unchanged, and every seeded row read against the`);
console.log(`      present is older by the age of the pin. Both are correct and they are different facts.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A post written now reads as written now, and the record ages with the world.\n");
process.exit(0);
