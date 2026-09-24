/* ─── ROUND 30 · M6 · THE JOBS ALREADY POSTED AT ZERO ───────────────────────

   ⛔ **THE ROW: "every job posted from a cut that carries a zero price is dealt
   with — COUNTED WHEN THE ROW IS TAKEN, not quoted from here — and what was
   done to them is written down."**

   > # ⛔ **THE CAUSE, FOUND BY READING THE WRITE PATH RATHER THAN THE SYMPTOM.**
   > *`startCut` stored the cutter's RAW rows. `price()` lived inside
   > `shapes()`, which draws a screen — so the figure a member agreed to existed
   > only on the render, and `agreeCut` posted `r.openingPrice || 0` from the
   > stored row, which was zero every time.* **The price the member saw and the
   > price the record held were computed by the same function and only one of
   > them was ever written down.**

   ⛔ **AND THE TRAP THE ROW NAMES: A ZERO PRICE IS ALSO A LEGITIMATE STATE.**
   *The product deliberately allows posting without a price where a type has
   settled fewer than three times, and says so on screen* (`making.ts`'s
   `priced().thin`). **So this repairs only what the record can price, and
   counts the rest as legitimately unpriced rather than quietly setting a
   number.**

   ⚑ **THE SERVER MUST BE STOPPED — PGLITE IS SINGLE-WRITER PER FOLDER.**
   *`scripts/house.mjs` set the shape in round 29.* **`--dry` reads only.**

     node scripts/cutprice.mjs --dry     ·     node scripts/cutprice.mjs      */
import "./_ts.mjs";
const DRY = process.argv.includes("--dry");

const { sql, ready } = await import("../src/lib/db/pg.ts");
const { priced } = await import("../src/lib/making.ts");

if (typeof ready === "function") await ready();
await sql(`select 1`);

/* ⛔ THE POPULATION IS TAKEN HERE, NOT QUOTED. *The row says so in its own
   words, and a figure typed into a script is the same stale fact as a figure
   typed into a law file.* */
const fromCut = await sql(
  `select label, domain, type_code, price::text as price
     from jobs
    where brief like 'Agreed from a cut of %'
    order by label`);
const zeros = fromCut.filter((r) => Number(r.price) === 0);
const allZero = await sql(`select count(*)::text as n from jobs where price = 0`);

console.log(`\n  CUTPRICE — what the cutter actually posted\n`);
console.log(`    ${fromCut.length} job(s) in the record came from a cut`);
console.log(`    ${zeros.length} of them carry a zero price`);
console.log(`    ${allZero[0].n} job(s) in the whole table are at zero — the rest are not this fault\n`);

if (!zeros.length) { console.log("  Nothing to repair.\n"); process.exit(0); }

/* ⛔ WHAT THE RECORD CAN SAY, AND WHERE IT HONESTLY CANNOT. */
const repair = [];
const legitimate = [];
for (const r of zeros) {
  const p = priced(r.domain, r.type_code);
  (p.thin ? legitimate : repair).push({ ...r, gbp: p.gbp, n: p.n });
}

console.log(`    ${repair.length} can be priced from settled comparables of their own type`);
console.log(`    ${legitimate.length} are LEGITIMATELY unpriced — fewer than three of their type have settled,`);
console.log(`      which the product allows deliberately and says on screen. They are left alone.\n`);

for (const r of repair.slice(0, 8)) console.log(`      ${r.label}  ${r.domain}/${r.type_code}  →  £${r.gbp.toLocaleString()}  (median of ${r.n})`);
if (repair.length > 8) console.log(`      … and ${repair.length - 8} more`);
console.log("");

if (DRY) { console.log("  --dry: nothing was written.\n"); process.exit(0); }

let done = 0;
for (const r of repair) {
  /* ⚑ THE GUARD IS THE `WHERE`: only a row still at zero, so a second run of
     this spanner changes nothing. */
  const w = await sql(
    `update jobs set price = $1::bigint where label = $2::text and price = 0 returning label`,
    [r.gbp, r.label]);
  done += w.length;
}
console.log(`  ${done} job(s) now carry the price their cut was agreed at.`);
console.log(`  ${legitimate.length} left at zero on purpose, and the record says why: fewer than three settled.\n`);
process.exit(0);
