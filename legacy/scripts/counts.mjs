/* ─── ROUND 36 · N5 · THE COUNT BESIDE A MEDIAN IS THE POPULATION ──────────

   ⛔ **A DISPLAY LIMIT WEARING A POPULATION.** *`MakeDesk` prints "median of
   {n} settled" beside every priced row. `n` came from `comparables()`, which
   `.slice(0, 8)` — so `SEC.AUDIT.DIFF`, whose real settled population is 16,
   told every member it had seen 8.* **Driven before the fix: 36 of the 44
   registry types understated themselves.**

   > # ⛔ **AND `consensus.ts` HAD ALREADY WRITTEN THE RULE THIS BROKE:**
   > *"`typeSettlements` reports the real population; `comparables` stays the
   > eight most recent to draw."* **Stated in round nine, about this exact
   > fault, and broken in a third place.**

   ⚑ **THE MEDIAN IS NOT WIDENED AND THIS GATE ASSERTS THAT TOO.** *A price is
   what a type settles for NOW, so it is drawn from the eight most recent on
   purpose — widening it would be a different figure wearing the same label.*

     npm run counts                                                          */
import "./_ts.mjs";
const SELFTEST = process.argv.includes("--selftest");
const { typeSettlements, comparables } = await import("../src/lib/consensus.ts");
const { priced } = await import("../src/lib/making.ts");
const { TYPE_BY_CODE } = await import("../src/lib/taxonomy.ts");

const findings = [];
const types = Object.values(TYPE_BY_CODE);
let wider = 0, thin = 0, checked = 0;

for (const t of types) {
  const pop = typeSettlements(t.domain, t.code).length;
  const drawn = comparables(t.domain, t.code).length;
  const p = priced(t.domain, t.code);
  checked++;
  if (pop > drawn) wider++;
  if (p.thin) thin++;

  /* ① THE COUNT IS THE POPULATION. */
  if (p.n !== pop) findings.push(`${t.code}: says ${p.n} settled where the record holds ${pop}`);
  /* ② AND THE DRAW IS STILL EIGHT — the rule, not the bug. */
  if (drawn > 8) findings.push(`${t.code}: drew ${drawn} comparables — the draw is the eight most recent`);
  if (drawn !== Math.min(pop, 8)) findings.push(`${t.code}: drew ${drawn} of a population of ${pop}`);
  /* ③ AND THE THIN BAR HAS NOT MOVED: under three settlements, no price. */
  if (p.thin !== pop < 3) findings.push(`${t.code}: refuses=${p.thin} on a population of ${pop} — the bar is three`);
  if (p.thin && p.gbp) findings.push(`${t.code}: refuses a price and quotes £${p.gbp}`);
}

/* ⛔ AND THE ASSERTION HAS TEETH, WHICH IS THE HALF A COUNT CANNOT PROVE.
   *If no type's population exceeded the draw, ① would pass on a product that
   still printed the slice — the gate would be green and blind.* */
if (!wider) findings.push("no type has more settlements than the draw, so this gate cannot see the fault it exists for");
if (!thin) findings.push("no type is below the bar, so the thin-record refusal is untested here");

if (SELFTEST) {
  console.log(`\n  SELFTEST — the fault this gate was written for, restated:`);
  console.log(`  \`priced().n\` taking its value from a \`.slice(0, 8)\` instead of the population.`);
  console.log(`  ${wider} of ${checked} types would understate themselves.\n`);
  process.exit(wider ? 0 : 1);
}

console.log(`\n  COUNTS — ${checked} registry types\n`);
console.log(`    ${findings.length ? "✗" : "✓"}  ⛔ the count beside a median is the POPULATION, not the draw`);
console.log(`    ·  ${wider} type(s) hold more settlements than the eight drawn — the fault's own population`);
console.log(`    ·  ${thin} type(s) are under the bar of three and refuse a price\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 10).map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  A member is told how many jobs of that type have settled, not how many fitted on the screen.\n");
process.exit(0);
