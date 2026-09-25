/* ─── ROUND 38 · N1 · THE COST STOPS GROWING WITH THE NUMBER OF POSTS ───────

   ⛔ **A STOPWATCH ON ONE PAGE LOAD CANNOT PROVE THIS ROW, AND THE ATTEMPT IS
   RECORDED BECAUSE IT LOOKED LIKE A RESULT.** *Driven 2026-09-25, before and
   after removing eighty-four whole-set scans: 42 posts and 6,255 characters both
   ways — correct, that is the END — and **1,054ms against 1,071ms**, because the
   record holds 382 posts and eighty-four scans of 382 rows is free.*

   > # ⛔ **THE FAULT IS GROWTH. SO THE INSTRUMENT MEASURES GROWTH.**
   > *It runs the Wire's own functions over synthetic sets of two sizes and asks
   > what the cost did when the archive got eight times bigger.* **Linear work
   > roughly octuples; quadratic work goes up sixty-four times, and that is the
   > difference this gate can see and a page load cannot.**

   ⚑ **IT TOUCHES NO DATABASE AND NO SERVER.** *These are pure functions over an
   array — which is why they could be quadratic without anybody noticing.*

     npm run grow                                                            */
import "./_ts.mjs";
const { lensFeed, applyHouseRules, notices, repliesByParent, HOT_WINDOWS, hotBricks, lensCount } = await import("../src/lib/wire.ts");

/* ⛔ BIG ENOUGH THAT THE SMALL READING IS NOT NOISE. *Driven at 1,000 and 8,000:
   every measurement came back under a millisecond, the noise guard collapsed all
   four ratios to 1.0×, and the gate printed four ticks while measuring nothing —
   a green that could not go red.* **Below the floor is COULD NOT MEASURE, never
   a pass.** */
const findingsEarly = [];
const SMALL = 20_000, BIG = 160_000;
/* ⛔ THE FLOOR MOVED DOWN WHEN THE CODE GOT FAST, AND THAT IS THE RIGHT ORDER.
   *At 2ms the gate reported COULD NOT MEASURE on a fixed product — honest, and
   useless. With `REPEAT` averaging twenty runs, a third of a millisecond is a
   stable reading rather than noise.* */
const FLOOR_MS = 0.3;
const RATIO = BIG / SMALL;
/* ⛔ THE BAR, AND IT IS GENEROUS ON PURPOSE. *Linear is 8×. A constant factor,
   a sort's log term and a cold JIT all push a true-linear measurement above it,
   so the bar is 3× linear — and quadratic, at 64×, is nowhere near it.* */
const BAR = RATIO * 3;

/* one synthetic archive, deterministic, shaped like the real one: a fifth are
   replies, every post has a handful of likes, a few carry refs. */
const make = (n) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const reply = i % 5 === 0 && i > 0;
    out.push({
      id: `p${i}`, author: `m${i % 60}`, kind: "say",
      /* ⛔ THE BODIES ARE DISTINCT. *`applyHouseRules` dedupes on the whole post
         text, so identical bodies would collapse the set and measure nothing.* */
      body: `post number ${i} about something`,
      at: 1_700_000_000_000 + i * 1000,
      likes: [`m${(i + 1) % 60}`, `m${(i + 2) % 60}`],
      refs: i % 11 === 0 ? [{ kind: "member", label: "m7" }] : [],
      parent: reply ? `p${i - 1}` : undefined,
      audience: "everyone",
    });
  }
  return out;
};

/* ⛔ EACH MEASUREMENT IS REPEATED UNTIL IT MEANS SOMETHING. *Driven: the small
   reading for `replies` came back at 0.6ms against 28.3ms — a 47× jump that the
   floor guard swallowed as "not measured", which is a noise rule hiding the
   exact signal this gate exists to see.* **Repeat, then divide: both ends of the
   ratio are then real readings of the same work.** */
const REPEAT = 20;
const time = (fn) => {
  const t = process.hrtime.bigint();
  for (let i = 0; i < REPEAT; i++) fn();
  return Number(process.hrtime.bigint() - t) / 1e6 / REPEAT;
};
const runs = (rows) => {
  const you = "m7";
  return {
    feed: time(() => applyHouseRules(lensFeed("all", you, rows))),
    replies: time(() => repliesByParent(rows)),
    notices: time(() => notices(you, rows)),
    hot: time(() => { for (const w of HOT_WINDOWS) hotBricks(w.id, rows); }),
  };
};

/* ─── ⛔ THE PROPERTY THE TAB COUNTS NOW REST ON ────────────────────────────

   *The three lens tabs used to fold the whole archive through `applyHouseRules`
   to produce their number. They call `lensCount` instead, which filters and
   counts — and that is only the same figure because **the house rules defer, they
   never drop**.*
   ⛔ **THAT IS A PROPERTY, NOT A COMMENT, SO IT IS ASSERTED.** *The day a rule
   starts dropping a post, the tabs would silently over-report and the feed would
   quietly disagree with them — which is the exact fault the comment above
   `const FEED` was written about.* */
{
  const twins = make(400).map((p, i) => ({ ...p, body: `same ${i % 3}`, house: i % 4 === 0 }));
  for (const [what, xs] of [["distinct", make(400)], ["twins and house posts", twins]]) {
    const out = applyHouseRules(xs);
    if (out.length !== xs.length)
      findingsEarly.push(`⛔ applyHouseRules DROPPED ${xs.length - out.length} of ${xs.length} on ${what} — the lens tab counts read `
        + `lensCount, which counts what the lens holds, so a rule that drops makes every tab over-report`);
  }
  /* and the count agrees with the feed it describes, on the real shape */
  const rows = make(2_000);
  for (const lens of ["global", "trending", "following"]) {
    const feed = applyHouseRules(lensFeed(lens, "m7", rows)).length;
    const count = lensCount(lens, "m7", rows);
    if (feed !== count) findingsEarly.push(`⛔ the ${lens} tab would say ${count} over a feed of ${feed} — a tab and a feed disagreeing is the fault the FEED comment records`);
  }
}

/* warm the JIT on a throwaway set, or the first measurement carries compilation */
runs(make(200));
const small = runs(make(SMALL));
const big = runs(make(BIG));

const rows = [];
const findings = [...findingsEarly];
for (const k of Object.keys(small)) {
  if (small[k] < FLOOR_MS) {
    /* ⛔ AND "TOO SMALL TO MEASURE" IS NOT A PASS WHEN THE BIG ONE IS NOT SMALL.
       *A reading under the floor at 20,000 posts beside a large one at 160,000
       is the shape of the fault, not an absence of evidence.* */
    if (big[k] > FLOOR_MS * RATIO * 3) findings.push(`⛔ ${k} is under the floor at ${SMALL} posts and ${big[k].toFixed(1)}ms at ${BIG} — too fast to time small and too slow to ignore big, which is the shape of superlinear`);
    rows.push({ k, small: small[k], big: big[k], grew: null }); continue;
  }
  const grew = big[k] / small[k];
  rows.push({ k, small: small[k], big: big[k], grew });
  if (grew > BAR) findings.push(`⛔ ${k} grew ${grew.toFixed(1)}× when the archive grew ${RATIO}× — that is not linear, and it is what a member pays for on every page view`);
}

console.log(`\n  GROW — the Wire's own functions over ${SMALL} posts and ${BIG}, a ${RATIO}× archive\n`);
for (const r of rows)
  console.log(`    ${r.grew === null ? "·" : r.grew > BAR ? "✗" : "✓"}  ${r.k.padEnd(8)} ${r.small.toFixed(1)}ms → ${r.big.toFixed(1)}ms · ${r.grew === null ? "under the floor, not measured" : r.grew.toFixed(1) + "×"}`);
console.log(`\n    the bar is ${BAR}× — three times linear, and quadratic would be ${RATIO * RATIO}×\n`);

const measured = rows.filter((r) => r.grew !== null).length;
if (!measured) { console.log(`  ⛔ COULD NOT MEASURE — every reading at ${SMALL} posts was under ${FLOOR_MS}ms, so no ratio means anything. Raise the sizes.\n`); process.exit(2); }
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log("  Eight times the archive costs about eight times the work, not sixty-four.\n");
process.exit(0);
