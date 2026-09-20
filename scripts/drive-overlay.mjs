/* ─── drive-overlay.mjs — THE CONSENSUS'S §6, AND THE RULE THE PAGE CANNOT SHOW

   The overlay's whole discipline is one sentence the old refusal got right:
   *"an overlay assembled from keywords would be a claim the record cannot
   support."* So an item lands on a series only where the TYPE CODE it names
   belongs to that field — an identifier the record wrote, never a resemblance
   between a headline and a field name.

   ⛔ AND THAT CANNOT BE PROBED THROUGH THE DOM. Breaking `policyEvents` to put
   every item in one field left `npm run spec` green: four items, each saying
   "bears on X in Y", each surviving the right filter, the page agreeing with
   itself and wrong. The claim only exists against the record, so it is checked
   against the record.

   Run:  node scripts/drive-overlay.mjs
*/
import { createJiti } from "jiti";
const jiti = createJiti(import.meta.url, { interopDefault: true });
const O = await jiti.import("../src/lib/overlay.ts");
const { BRICKS } = await jiti.import("../src/lib/seed.ts");
const { POSTS } = await jiti.import("../src/lib/content.ts");
const { DOMAIN_BY_ID } = await jiti.import("../src/lib/taxonomy.ts");

const events = O.policyEvents();
const raw = POSTS.filter((p) => p.outsideEvent);
console.log(`\n  ${raw.length} posts carry a dated external item · ${events.length} placed\n`);

let bad = 0;
for (const e of events) {
  /* every brick of that exact type code, and the field they are all in */
  const of = BRICKS.filter((b) => b.typeCode === e.instrument);
  const fields = [...new Set(of.map((b) => b.domain))];
  const ok = of.length > 0 && fields.length === 1 && fields[0] === e.domain;
  if (!ok) bad++;
  console.log(`  ${ok ? "✓" : "✗"} ${e.instrument.padEnd(20)} → ${DOMAIN_BY_ID[e.domain].name.padEnd(22)} (${of.length} jobs of that type, in ${fields.map((f) => DOMAIN_BY_ID[f].name).join(", ") || "no field"})`);
}
console.log(`\n  ${bad === 0 ? "✓" : "✗"} every item is placed in the field its own type code belongs to`);

/* and nothing was placed that the record did not carry */
const codes = new Set(raw.map((p) => p.outsideEvent.instrument));
const invented = events.filter((e) => !codes.has(e.instrument));
console.log(`  ${invented.length === 0 ? "✓" : "✗"} nothing is placed that no post carries`);

/* and the week arithmetic agrees with the series it is drawn on */
const weeks = 26, DAY = 86_400_000;
const { NOW } = await jiti.import("../src/lib/taxonomy.ts");
const placed = O.overlayFor(null, weeks);
const off = placed.filter((e) => {
  const expect = weeks - 1 - Math.floor((NOW - e.at) / (7 * DAY));
  return e.week !== expect || e.week < 0 || e.week >= weeks;
});
console.log(`  ${off.length === 0 ? "✓" : "✗"} every mark sits on the week the series puts that date in (${placed.length} in window)\n`);
