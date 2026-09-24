/* ─── ROUND 25 · J6 · HOW MANY FILES STILL READ THE PROTAGONIST ────────────

   ⛔ **`BRIEF-25` J6: "A COUNT IS PUBLISHED AND BECOMES A RATCHET: how many
   files still read the hardcoded constant. It may only go down, and a check
   enforces it — the same shape as the acts counter that went 36 → 27."**

   > # ⛔ **`ME` IS THE KEY THE WHOLE RECORD WAS GENERATED FROM, AND IT IS NOT A BUG — IT IS A STAGE OF THE BUILD.**
   > *The row says so itself: "this row is the first cut of a larger piece and
   > says so. The whole problem is several rounds."* **So this gate does not
   > forbid it. It counts it, prints every file, and refuses to let the number
   > rise.**

   ⚑ **AND IT COUNTS FILES, NOT REFERENCES.** *A file that reads the constant
   forty times is one surface showing one member's life; a file that reads it
   once is the same fault at the same size.* **The unit is the thing a reader
   meets.**

   ⛔ **EVERY EXEMPT FILE SAYS WHY**, because an exemption with no reason beside
   it is how an exemption becomes a habit.

   ── ⛔ ROUND 26 · K4 · THE FOURTH CLASS, AND IT IS A REFUTATION OF THE ROW ──

   > # ⛔ **`BRIEF-26` K4 ASKS FOR "ONLY ITS THREE DECLARED EXEMPTIONS". THAT TARGET IS NOT REACHABLE AND THE REASON IS NOT WORK LEFT UNDONE.**
   > **Four files do not READ the protagonist the way a surface does — they
   > GENERATE the record around her**, which is `seed.ts`'s own class and
   > `seed.ts`'s own reason for being exempt since this gate was written.
   > *`content.ts` builds every room as `parties = [ME, other]` and every request
   > as `to: ME`. `attach.ts` seeds her four attachments so the owner's control
   > is reachable at all. `outside.ts` is one member's connected mailbox.
   > `Generated.tsx` exists to SAY the record is hers, and returns null when the
   > reader IS her — it cannot not name her.*
   > ⛔ **Round 21 `D4` ruled the boundary and it has not moved: "generating a
   > second life for a second member is not a session change."** *Emptying these
   > four is emptying the record, which is a round of its own.*

   ⚑ **SO THE GATE NOW SEPARATES THE TWO, and it is a stronger check than the
   count it replaces:** *a `reader` is any file that is not on this list, and
   **ONE is a failure** — not "more than last time".* **A new surface reading the
   constant fails the build on the commit that writes it.**

   Run with the dev server up or down:  npm run me                          */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SELFTEST = process.argv.includes("--selftest");

/* ⛔ THE CEILING, AND IT IS TODAY'S COUNT RATHER THAN A ROUND NUMBER. *Before
   `J6`: 56 files. After the rail, My Work and the two Money surfaces: 52.*
   **Lower it in the commit that moves a surface onto the viewer; never raise
   it.**
   ⛔ **ROUND 26 · K1 · 52 → 46.** *The Market, the lens, a job page, a block and
   the Studio — the five places a member ACTS from.* ⚑ **AND THE FIVE ONLY FELL
   BECAUSE THE FALLBACK MOVED.** *Four of them had read the session since round
   23 and still counted here, because `(await viewer())?.handle ?? ME` imports
   the constant to spell one `??`. `db/session.ts` now exports `youAre()` and
   `handleOf()` — the exemption below already said this file "names it as the
   fallback", and that is now the only file that does.*
   ⚑ **AND THE FORTY-SEVENTH WAS `lib/market.ts`.** *The two market pages were
   already on the session and `/market/open` STILL read byte-identical to two
   different members — because every figure on both comes through the nine
   lenses, and a lens took no viewer.* **`visibleBricks`, `lensRows` and
   `lensCount` now take `who` as a REQUIRED argument**, which is how the two
   callers that still pass the constant — `app/page.tsx` and `lib/atlas.ts` —
   came to say so in writing instead of by default.
   ⛔ **ROUND 26 · K2 · 46 → 41.** *The Race, the Societies, the Network and
   Pantara Life's two routes — the places a member READS about themselves.*
   ⚑ **THE NETWORK ALONE WAS TWENTY-SIX READS ON ONE PAGE**, and every function
   it calls already took a handle; not one was being given the reader's. **The
   Race was the sharp one and needed no new empty state at all** — `meRank`
   already falls to `-1`, the doorway already reads "unranked", and the standing
   dial was already behind `meRank >= 0`. *The structure was right and the
   subject was wrong.*
   ⛔ **ROUND 26 · K3 · 41 → 37.** *The Inbox, the Workroom, the Clerk, a call —
   and `lib/outside.ts`, which is one member's connected mailbox and had no
   owner at all.* ⛑ **AND THE ROW'S REAL FIND WAS NOT A COUNT:** the Inbox
   filtered threads with `t.members.includes(you) || t.kind === "society"`, and
   that second half is not a filter — **it is a hole, on the READ path, that let
   any member read every society room's whole history.** */
export const CEILING = 37;

const EXEMPT = {
  "src/lib/seed.ts": "declares it — the record is generated around one member and this is where that is said",
  "src/lib/db/session.ts": "names it as the fallback when there is no session, which is the one honest use",
  "scripts/me.mjs": "this file",
  /* ⛔ THE GENERATORS. They build the record around her; they do not read her
     on behalf of somebody looking at a screen. Each says what it generates. */
  "src/lib/content.ts": "GENERATOR — every room is `parties = [ME, other]` and every request `to: ME`",
  "src/lib/attach.ts": "GENERATOR — seeds her four attachments so the owner's own control is reachable",
  "src/lib/outside.ts": "GENERATOR — one member's connected mailbox, and `connected()` says whose",
  "src/components/Generated.tsx": "SAYS the record is hers, by name, and renders nothing when the reader IS her",
};

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
});

/* a bare `ME` token — not `MEMBER_BY_HANDLE`, not `SOME`, not a word in prose */
const READS = /(?<![A-Za-z0-9_$])ME(?![A-Za-z0-9_$])/;
const files = [];
for (const f of walk("src")) {
  if (EXEMPT[f]) continue;
  const src = readFileSync(f, "utf8");
  /* ⛔ CODE, NOT COMMENTS. *Half of this repo's comments say the word while
     explaining that a line no longer uses it, and a gate that counted those
     would go up every time somebody wrote down why it went down.* */
  const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  if (READS.test(code)) files.push(f);
}

if (SELFTEST) {
  /* ⛔ ROUND 26 · K4 · THE INJURY IS A FILE, NOT A NUMBER. *Lowering the ceiling
     by one tested arithmetic; the gate now tests a RULE — nothing outside the
     declared list may read the constant — so the honest injury is to write a
     file that does.* **It is created, measured and deleted here, and the gate
     must name it.** */
  const { writeFileSync, unlinkSync } = await import("node:fs");
  const probe = "src/lib/zz-selftest-me.ts";
  writeFileSync(probe, 'import { ME } from "./seed";\nexport const who = ME;\n');
  /* ⛔ AND IT RE-RUNS THE GATE'S OWN WALK, not a second copy of the predicate.
     *A selftest that re-implements what it is testing passes when the gate is
     deleted.* */
  let caught = false, said = "";
  try {
    const again = [];
    for (const f of walk("src")) {
      if (EXEMPT[f]) continue;
      const bare = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
      if (READS.test(bare)) again.push(f);
    }
    caught = again.includes(probe);
    said = again.join(", ");
  } finally { unlinkSync(probe); }
  console.log(`\n  SELFTEST — a new file that reads the protagonist, written into src/.`);
  console.log(`  Nothing outside the declared list may, so the gate must name it.\n`);
  console.log(`  ${caught ? `✓  it did: ${said}.` : "⛔  IT DID NOT — a new surface could read the constant and pass."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  ME — ${files.length} file(s) outside the declared list read the protagonist\n`);
for (const f of files.slice(0, 12)) console.log(`    ${f.replace(/^src\//, "")}`);
if (files.length > 12) console.log(`    …and ${files.length - 12} more`);
console.log(`\n  declared — ${Object.keys(EXEMPT).length}, and each says why:`);
for (const [f, w] of Object.entries(EXEMPT)) console.log(`    ${f.replace(/^src\//, "").padEnd(26)} ${w}`);
console.log("");

if (files.length) {
  console.log(`  ⛔ ${files.length} FILE(S) READ THE CONSTANT — and the answer is not a higher number.`);
  console.log(`     A surface reading it is a page showing one seeded character's life to everybody:`);
  console.log(`     1000 beta members on a forwardable link, all landing in the same life. Read the`);
  console.log(`     viewer — \`youAre()\` from \`lib/db/session.ts\` — or, if the file GENERATES the`);
  console.log(`     record rather than reading it, declare it in EXEMPT with what it generates.\n`);
  process.exit(1);
}
console.log("  Nothing outside the declared list reads it.\n");
process.exit(0);
