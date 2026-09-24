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

   ⛔ **THREE FILES ARE EXEMPT AND EACH SAYS WHY**, because an exemption with no
   reason beside it is how an exemption becomes a habit.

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
  const raised = files.length > CEILING - 1;
  console.log(`\n  SELFTEST — the ceiling lowered by one, against today's count.`);
  console.log(`  The ratchet must fire.\n`);
  console.log(`  ${raised ? `✓  it did: ${files.length} files read it against a ceiling of ${CEILING - 1}.` : "⛔  IT DID NOT — the count cannot be watched falling."}\n`);
  process.exit(raised ? 0 : 1);
}

console.log(`\n  ME — ${files.length} file(s) still read the protagonist, ceiling ${CEILING}\n`);
for (const f of files.slice(0, 12)) console.log(`    ${f.replace(/^src\//, "")}`);
if (files.length > 12) console.log(`    …and ${files.length - 12} more`);
console.log(`\n    exempt: ${Object.keys(EXEMPT).length} — ${Object.entries(EXEMPT).map(([f, w]) => `${f.replace(/^src\//, "")} (${w.slice(0, 40)}…)`).join(" · ")}\n`);

if (files.length > CEILING) {
  console.log(`  ⛔ THE COUNT WENT UP — ${files.length} against a ceiling of ${CEILING}.`);
  console.log(`     A new surface reading the constant is a new page showing one seeded character's`);
  console.log(`     life to everybody. Read the viewer, or lower nothing and raise CEILING with the`);
  console.log(`     argument in the commit.\n`);
  process.exit(1);
}
console.log("  It only goes down.\n");
process.exit(0);
