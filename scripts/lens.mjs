/* ─── ROUND 38 · N1 · THE TWO LENS DEFINITIONS AGREE, OR THIS FAILS ─────────

   ⛔ **THERE ARE TWO, AND THAT IS A DECISION RATHER THAN AN OVERSIGHT.**
   *`lensPass` in `src/lib/wire.ts` serves the GENERATED RECORD — a file of 382
   posts that cannot grow. `READABLE` in `src/lib/db/posts.ts` serves the TABLE,
   which is the platform.* **The alternative was to keep one definition in
   TypeScript and go on loading every row to apply it, which is the fault the row
   exists to end.**

   > # ⛔ **SO THE DUPLICATION IS A CHECKED EQUIVALENCE, NOT TWO BELIEFS.**
   > *This runs both over the same rows and fails if they disagree by a single
   > post — which is the fault the comment above `const FEED` records, one layer
   > down: a tab and a feed that quietly describe different sets.*

   ⛒ **AND IT CHECKS THE WINDOW, WHICH IS A MEASURED APPROXIMATION.** *The house
   rules defer a post past its twin, so a post inside the first 42 can be pushed
   out. Driven: a window of exactly `FEED` gives a DIFFERENT order; `2 × FEED`
   gives an identical one.* **The gate folds the window and folds the whole set
   and requires the same forty-two, in the same order.**

   Run with the dev server DOWN:  npm run lens                                */
import "./_ts.mjs";
const { postsFromDb, lensPageFromDb, lensCountsFromDb } = await import("../src/lib/db/posts.ts");
const { lensFeed, applyHouseRules, lensScope } = await import("../src/lib/wire.ts");
const { ME } = await import("../src/lib/seed.ts");

const FEED = 42, WINDOW = FEED * 4;
const LENSES = ["following", "trending", "global"];
const findings = [];

const all = await postsFromDb();
if (!all.length) {
  console.log("\n  ⛔ COULD NOT MEASURE — the posts table is empty, so there is nothing to compare the array against.\n");
  process.exit(2);
}
/* ⛔ THE SCOPE COMES FROM `wire.ts`, NOT FROM A COPY HERE. *A gate that computes
   the sets itself is a fourth definition of them, and it would agree with the
   product right up until somebody changed one.* */
const { rooms, follows } = lensScope(ME);

const rows = [];
for (const lens of LENSES) {
  /* ① THE SAME POSTS — the set, not the order */
  const mine = new Set(lensFeed(lens, ME, all).map((p) => p.id));
  const theirs = new Set((await lensPageFromDb(lens, rooms, follows, 100_000)).map((p) => p.id));
  const onlyTs = [...mine].filter((x) => !theirs.has(x));
  const onlySql = [...theirs].filter((x) => !mine.has(x));
  if (onlyTs.length || onlySql.length)
    findings.push(`⛔ the ${lens} lens differs: ${onlyTs.length} post(s) only TypeScript lets through (${onlyTs.slice(0, 3).join(" ")}), ${onlySql.length} only SQL does (${onlySql.slice(0, 3).join(" ")})`);

  /* ② AND THE WINDOW REPRODUCES THE UNBOUNDED FOLD, TO THE ORDER */
  const whole = applyHouseRules(lensFeed(lens, ME, all)).slice(0, FEED).map((p) => p.id);
  const win = applyHouseRules(await lensPageFromDb(lens, rooms, follows, WINDOW)).slice(0, FEED).map((p) => p.id);
  const same = whole.join(",") === win.join(",");
  if (!same) {
    const at = whole.findIndex((x, i) => x !== win[i]);
    findings.push(`⛔ the ${lens} feed drawn from a window of ${WINDOW} differs from the unbounded fold at position ${at} — ${whole[at] ?? "(end)"} against ${win[at] ?? "(end)"}. The window is too narrow for this archive`);
  }
  rows.push({ lens, set: mine.size, same });
}

/* ③ AND THE COUNTS ARE THE COUNTS */
const counts = await lensCountsFromDb(rooms, follows);
for (const lens of LENSES) {
  const ts = lensFeed(lens, ME, all).length;
  if (counts[lens] !== ts) findings.push(`⛔ the ${lens} tab would say ${counts[lens]} where the lens holds ${ts}`);
}

console.log(`\n  LENS — ${all.length} posts in the table, as @${ME}\n`);
for (const r of rows)
  console.log(`    ${r.same ? "✓" : "✗"}  ${r.lens.padEnd(9)} ${String(r.set).padStart(4)} posts · the two definitions agree, and a window of ${WINDOW} draws the same ${FEED}`);
console.log(`    ${LENSES.every((l) => counts[l] === lensFeed(l, ME, all).length) ? "✓" : "✗"}  counts    ${LENSES.map((l) => `${l} ${counts[l]}`).join(" · ")}\n`);

if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  The table and the array describe the same lens, and a bounded window draws the same screen.\n");
process.exit(0);
