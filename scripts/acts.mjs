/* ─── ROUND 23 · G1 · THE FIVE RULES, AS A GATE OVER THE TREE ───────────────

   ⛔ **THE ROW'S CHECKER: "every write in `src/server/acts/` is one statement,
   no act imports another, and NO ACT SIGNATURE ACCEPTS A MEMBER IDENTIFIER.
   Driven to fail first by adding an act that takes `who`."**

   **THE FIVE RULES, FROM `arch/THE-BACKEND-TEMPLATE.md` §③:**
     1 one act = one file = one action = one statement, and no act calls another
     2 ⛔ the viewer is NEVER an argument
     3 every guard is a `WHERE` clause, never an `if` above the call
     4 an act returns what the surface should now show
     5 named after the member's sentence, not the table

   ⚑ **RULE 3 IS CHECKED THE ONLY WAY A READER CAN CHECK IT: an act whose
   statement has no `where` and is not an `insert` is named.** *A guard that
   lives in an `if` is invisible to a grep; a statement with no `where` at all
   is the shape that cannot have one.*

     node scripts/acts.mjs            ·  node scripts/acts.mjs --selftest      */
import { readdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";

const DIR = "src/server/acts";
const SELFTEST = process.argv.includes("--selftest");
/* ⛔ NOT `__selftest…`: THE LOOP SKIPS ANYTHING STARTING WITH `_`, WHICH IS HOW
   `_shape.ts` stays out of it — so the first version of this injury WAS NEVER
   READ, and the selftest reported a pass about a file the gate could not see.
   *§FOUR-V, inside the thing written to catch §FOUR-V.* */
const SHAM = join(DIR, "selftestImpersonate.ts");

if (SELFTEST) {
  /* ⛔ THE INJURY IS THE ROW'S OWN: an act that takes `who`. */
  writeFileSync(SHAM, `"use server";\nimport { sql } from "@/lib/db/pg";\nimport { viewer } from "@/lib/db/session";\nimport { did } from "./_shape";\nexport async function selftestImpersonate(who: string, note: string) {\n  await viewer();\n  await sql("update members set bio = $1 where label = $2", [note, who]);\n  return did("x");\n}\n`);
}

const findings = [];
const acts = [];
try {
  for (const f of readdirSync(DIR)) {
    if (!f.endsWith(".ts") || f.startsWith("_")) continue;
    const src = readFileSync(join(DIR, f), "utf8");
    const bare = src.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/.*$/gm, " ");
    const name = f.replace(/\.ts$/, "");

    /* one act = one file = one exported function */
    const exported = [...bare.matchAll(/export\s+async\s+function\s+(\w+)/g)].map((m) => m[1]);
    if (exported.length !== 1)
      findings.push(`${f}: exports ${exported.length} act(s) — one act is one file`);

    /* ─── 2 · THE VIEWER IS NEVER AN ARGUMENT, AND THE ONE EXCEPTION IS
       CHECKED RATHER THAN PROMISED ──────────────────────────────────────────
       ⛔ **`joinPantara` takes a handle and it is not an impersonation hole**:
       the handle is not *whose act is this*, it is the name being claimed by
       somebody who has no identity yet. *A rule with no room for that act would
       be a rule the door cannot obey.*
       ⚑ **SO THE EXEMPTION IS A FACT, NOT A DECLARATION: an act may take an
       identifier only if it reads NO viewer at all** — there is no session to
       read from — **and says so in a `NO VIEWER:` line.** Both halves are
       checked, so an act cannot buy its way out with a comment. */
    const sig = bare.match(/export\s+async\s+function\s+\w+\s*\(([^)]*)\)/s)?.[1] ?? "";
    const forbidden = sig.match(/\b(who|handle|member|memberId|subject|actor|as|viewer|userId|user)\b/);
    const readsViewer = /\bviewer\s*\(/.test(bare);
    const declares = /NO VIEWER:/.test(src);
    if (forbidden && readsViewer)
      findings.push(`${f}: takes “${forbidden[1]}” as an argument AND reads the session — an act that accepts who is an impersonation hole with a friendly signature`);
    if (forbidden && !readsViewer && !declares)
      findings.push(`${f}: takes “${forbidden[1]}” and reads no viewer, and does not say why in a NO VIEWER: line`);
    if (!forbidden && !readsViewer && !declares)
      findings.push(`${f}: reads no viewer and takes no identifier — nothing in it knows who is acting`);

    /* 1 · no act calls another act */
    const crossed = [...bare.matchAll(/from\s+"\.\/(\w+)"/g)].map((m) => m[1]).filter((x) => !x.startsWith("_"));
    if (crossed.length) findings.push(`${f}: imports the act(s) ${crossed.join(", ")} — no act calls another act`);

    /* ─── 1 · ONE STATEMENT, OR A TRANSACTION WITH A NAME OF ITS OWN ──────
       ⛔ **ROUND 28 · L1 · A STATEMENT IS A CALL, NOT A VERB, AND THE OLD RULE
       COUNTED VERBS.** *`acceptKind` is one `sql(...)` holding a data-modifying
       CTE — `with off as (delete …) insert …` — which is ONE statement to the
       database and was two to this gate.*
       ⚑ **THE ANSWER WAS NOT TO WRAP IT IN A TRANSACTION.** *That would have
       satisfied the gate while making a single-branch act look like something
       it is not — the gate teaching a lie, which is `ROUND-15`'s rule about a
       rule nothing reads, pointed the other way.*
       ⛔ **AND THE GUARD IS NOT WEAKER: two sequential `sql(...)` calls still
       count two**, which is the thing the rule exists to catch. *A CTE is one
       round trip and one atomic unit; two calls are neither.* */
    const writeCalls = [...bare.matchAll(/\b(?:sql|q)\s*(?:<[^>]*>)?\s*\(\s*`([^`]*)`/gs)]
      /* ⛔ ROUND 36 · N4 · AN ALIAS IS ORDINARY SQL AND THIS SAW A READ. *Driven:
         `update jobs j set holder = …` — a guarded take — was reported as
         "writes nothing", which is a gate describing a product fault that does
         not exist, and round 27 paid four times for that shape.* **`[as] alias`
         is optional between the table and `set`.** */
      .filter((m) => /\b(insert\s+into|update\s+\w+(?:\s+as)?(?:\s+\w+)?\s+set|delete\s+from)\b/i.test(m[1]));
    const writes = writeCalls.length;
    const inTx = /\btx\s*\(/.test(bare);
    if (writes > 1 && !inTx)
      findings.push(`${f}: ${writes} write statements and no transaction — if it needs two it is two acts, or a transaction with a name of its own`);
    if (!writes) findings.push(`${f}: writes nothing — an act that changes nothing is a read`);

    /* ─── 3 · A GUARD IS A `WHERE` CLAUSE, AND ROUND 23's `G2` MAKES IT
       STRUCTURAL RATHER THAN A HABIT ────────────────────────────────────────
       ⛔ **THE VIEWER'S OWN ID MUST APPEAR IN THE STATEMENT** — in the `where`
       that narrows it, or in the values that write it. *An act that reads the
       session and then writes a row the session does not appear in has read the
       viewer for decoration.*
       ⚑ The exception is the same one rule 2 has and it is the same fact: an
       act with `NO VIEWER:` has no session to put anywhere. */
    const guarded = /\bwhere\b/i.test(bare) || /insert\s+into/i.test(bare);
    if (!guarded) findings.push(`${f}: its statement has no “where” — a guard in the caller is one a new caller forgets`);
    const spendsViewer = /who\.id\b/.test(bare);
    if (readsViewer && !spendsViewer)
      findings.push(`${f}: reads the session and its statement never names \`who.id\` — the viewer is read for decoration, and the guard is somewhere a new caller can forget`);

    /* 4 · it returns what the surface should now show */
    if (!/\b(did|refused)\s*\(/.test(bare))
      findings.push(`${f}: does not return the shape from _shape.ts — an act returns what the surface should now show`);

    /* 5 · named after the sentence, not the table */
    if (/^(insert|update|delete|set|write|save|create)[A-Z]/.test(name))
      findings.push(`${f}: named after the table — “${name}” is a statement, not a sentence a member could say`);

    acts.push({ name, writes, tx: inTx });
  }
} catch (e) {
  console.log(`\n  ⛔ COULD NOT MEASURE — ${DIR} does not exist.\n`);
  process.exit(2);
}

/* ⛔ AND THE OTHER HALF OF "NO SECOND WAY TO WRITE EXISTS ANYWHERE" — every
   write path in the tree either IS an act or CALLS one. A route that writes its
   own SQL is a second seam, and the day one exists the rules above govern half
   the product. */
/* ⛔ TWO FILES ARE EXEMPT AND EACH SAYS WHY. *A list with no reason beside it is
   how an exemption becomes a habit.*
   · `src/lib/db/pg.ts` — the SPINE. Its only writes are `schema_migrations` and
     the migration files themselves; an act cannot own the thing that creates
     the tables acts write to.
   · `src/lib/db/session.ts` — the thing that MAKES a viewer. Rule 2 says an act
     reads the actor from the session; the session's own creation cannot, or the
     rule eats itself.

   ⛔ **ROUND 27 · K1 · AND TWO MORE, WHICH ARE THE SAME EXEMPTION ONE STEP OUT:
   A PERSON WHO HAS FORGOTTEN THEIR PASSWORD HAS NO SESSION AND CANNOT GET ONE.**
   *`npm run acts` named both on the commit that wrote them and it was right to
   — this list is the answer, not a suppression.*
   · `src/lib/db/reset.ts` — **the OTHER thing that makes a viewer possible.**
     *Round 25 refused `credentials.ts` as an act for the mirror reason ("writes
     nothing — an act that changes nothing is a read"); this one writes, and
     still cannot be an act, because rule 2 says an act reads the actor from the
     session and there is no session to read.* **To this product a person who
     has lost their password is a stranger.**
   · `src/lib/db/limit.ts` — **the doors' own counter, and it runs BEFORE
     anything is known about who is knocking.** *Its writes are `attempts` and
     nothing else; it is infrastructure in the same class as the spine, and an
     act that guarded the rate limit would need a rate limit.* */
const EXEMPT = new Set([
  "src/lib/db/pg.ts", "src/lib/db/session.ts",
  "src/lib/db/reset.ts", "src/lib/db/limit.ts",
]);
const strays = [];
(function scan(d) {
  for (const f of readdirSync(d, { withFileTypes: true })) {
    const q = join(d, f.name);
    if (f.isDirectory()) { if (!q.startsWith(DIR)) scan(q); continue; }
    if (!/\.tsx?$/.test(f.name)) continue;
    const src = readFileSync(q, "utf8").replace(/\/\*[\s\S]*?\*\//g, " ");
    if (EXEMPT.has(q)) continue;
    if (/\b(insert\s+into|update\s+\w+\s+set|delete\s+from)\b/i.test(src)) strays.push(q);
  }
})("src");
for (const s of strays)
  findings.push(`${s}: writes SQL outside ${DIR} — there is exactly one way to write anything`);

if (SELFTEST) {
  if (existsSync(SHAM)) unlinkSync(SHAM);
  const caught = findings.some((f) => f.includes("selftestImpersonate"));
  console.log(`\n  SELFTEST — an act that takes \`who\` as its first argument.`);
  console.log(`  ${caught ? "✓  the gate named it." : "⛔  IT PASSED — the reader is reading nothing."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  ACTS — ${acts.length} act(s) in ${DIR}\n`);
for (const a of acts)
  console.log(`    ✓  ${a.name.padEnd(24)} ${a.writes} statement${a.writes === 1 ? "" : "s"}${a.tx ? ", in a transaction with a name of its own" : ""}`);
console.log(`\n    the viewer is never an argument · no act calls another · every guard is a where clause`);
console.log(`    and ${strays.length} write path(s) exist outside this directory, beyond the spine and the session\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  One seam, and exactly one way to write anything.\n");
process.exit(0);
