/* ─── ROUND 22 · E2 · THE MAP, AND IT IS CHECKED RATHER THAN CLAIMED ────────

   ⛔ **THE ROW'S FIRST ACT, IN ITS OWN WORDS: "write that mapping down and check
   it covers all eight, because *moved to the profile* is a claim about a
   CORRESPONDENCE, not about a feature."**

   ⚑ **AND THE DEFECT IT IS AGAINST IS ALREADY ON SCREEN.** `Onboard.tsx:45`'s
   `READS` table tells a member what each answer feeds — *"whether a job may be
   issued to you", "which of the twelve fields you are shown first"* — **and not
   one of the eight reaches any of the forty fields those sentences describe.**
   *The funnel has been naming destinations for three rounds and writing to a
   browser key one file reads.*

   **WHAT THIS GATE ASSERTS, AND ALL THREE ARE THE SAME CLAIM FROM THREE SIDES:**
     ① every answer the funnel collects names a field that EXISTS on
        `Member`, `Consent` or `PersonalCard` — read out of `types.ts`, never
        typed here;
     ② no answer is unmapped, and no two answers claim one field;
     ③ ⛔ **and the map is checked against the FUNNEL** — an answer the funnel
        does not collect cannot be mapped, and an answer it collects that the
        map does not name is the fault this file exists to catch.

     node scripts/answers.mjs                                               */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/* ⛔ THE MAP. One row per ANSWER, and the field is a path into the shape the
   record already has — `Member.domains`, `Consent.recordVisibility`. Nothing
   here invents a field; `E2` moves answers INTO the forty that exist. */
const MAP = [
  ["handle",     "the handle",                    "Member.handle",                "E1 · the identity row's label, already written"],
  ["kind",       "person or company",             "Member.kind",                  "E2"],
  ["picked",     "the fields you work in",        "Member.domains",               "E2"],
  ["capital",    "the capital band",              "Member.capital",               "E2"],
  ["consent.record", "who sees your record",      "Consent.recordVisibility",     "E2"],
  ["consent.card",   "who sees your card",        "Consent.cardVisibility",       "E2"],
  ["consent.contact","who may contact you",       "Consent.contactable",          "E2"],
  ["finishedBy", "your first screen",             "PersonalCard.firstScreen",     "⛔ E3 — the field does not exist yet"],
  /* ⛔ ROUND 25 · J3 · TWO DESTINATIONS THAT ARE COLUMNS AND NOT FIELDS, WHICH
     IS THE WHOLE RULING. *`J4`: the absence of a credential ROW is the boundary
     between real and invented — so a nullable field on `Member` would have made
     that boundary a value somebody could set by accident.* **A lowercase path is
     a table and is checked against the migrations.** */
  ["email",      "the address a code goes to",    "credentials.email",            "J3"],
  ["password",   "the password",                  "credentials.password_hash",    "J3 · hashed, never recoverable"],
];

const types = readFileSync("src/lib/types.ts", "utf8");
const shapeOf = (name) => {
  const m = types.match(new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`));
  if (!m) return null;
  return new Set([...m[1].matchAll(/^\s{2}(\w+)\??:/gm)].map((x) => x[1]));
};
const SHAPES = { Member: shapeOf("Member"), Consent: shapeOf("Consent"), PersonalCard: shapeOf("PersonalCard") };

/* the funnel's own answers, read out of the component rather than listed here */
const onboard = readFileSync("src/components/Onboard.tsx", "utf8");
const collected = new Set([
  ...[...onboard.matchAll(/const \[(\w+), set\w+\] = React\.useState/g)].map((m) => m[1]),
]);
const CONSENT_KEYS = [...(onboard.match(/\{ record: null, card: null, contact: null \}/) ? ["record", "card", "contact"] : [])]
  .map((k) => `consent.${k}`);

const findings = [];
const seenField = new Map();
let missing = 0;

/* ⛔ ROUND 25 · J3 · A DESTINATION MAY BE A COLUMN. *Every answer before this
   round landed on a TypeScript interface; the credential deliberately does not
   — see the map's own note — so a lowercase path is read out of the migrations
   instead.* **The check is the same question asked of the right file.** */
const sqlText = readdirSync("db/migrations").filter((f) => f.endsWith(".sql"))
  .map((f) => readFileSync(join("db/migrations", f), "utf8")).join("\n");
const columnsOf = (table) => {
  const m = sqlText.match(new RegExp(`create table if not exists ${table} \\(([\\s\\S]*?)\\n\\);`));
  const own = new Set();
  if (m) for (const line of m[1].split("\n")) {
    const c = line.trim().match(/^([a-z_]+)\s+[a-z]/);
    if (c) own.add(c[1]);
  }
  for (const a of sqlText.matchAll(new RegExp(`alter table ${table} add column if not exists ([a-z_]+)`, "g"))) own.add(a[1]);
  return own;
};

for (const [answer, says, path, owner] of MAP) {
  const [shape, field] = path.split(".");
  const isTable = /^[a-z]/.test(shape);
  const set = isTable ? columnsOf(shape) : SHAPES[shape];
  if (!set || !set.size) {
    findings.push(isTable ? `${path}: no migration creates a table ${shape}` : `${path}: there is no interface ${shape} in types.ts`);
    continue;
  }
  if (!set.has(field)) { missing++; if (!/E3/.test(owner)) findings.push(`${path}: ${shape} has no field ${field}`); }
  if (seenField.has(path)) findings.push(`${path}: claimed by both ${seenField.get(path)} and ${answer}`);
  seenField.set(path, answer);

  const root = answer.split(".")[0];
  if (!collected.has(root) && !CONSENT_KEYS.includes(answer))
    findings.push(`${answer}: the funnel does not collect it — the map names an answer nobody is asked`);
}

/* ③ the other direction: an answer the funnel collects and the map forgets */
const NOT_ANSWERS = new Set(["step", "loaded", "verdict", "asking", "joining", "refused"]);
for (const c of collected) {
  if (NOT_ANSWERS.has(c)) continue;
  if (!MAP.some(([a]) => a.split(".")[0] === c))
    findings.push(`${c}: the funnel collects it and the map does not name it`);
}

console.log(`\n  THE ANSWERS — ${MAP.length} mapped · ${collected.size - NOT_ANSWERS.size} collected by the funnel\n`);
for (const [answer, says, path, owner] of MAP) {
  const [shape, field] = path.split(".");
  /* ⛔ ROUND 25 · J3 · THE SAME TWO SOURCES THE CHECK ABOVE USES. *The first
     version of this line read `SHAPES` only, so the two destinations that are
     COLUMNS printed with the mark for "this field does not exist yet" while the
     check three inches above them passed.* **A report that disagrees with its
     own gate is worse than no report.** */
  const ok = /^[a-z]/.test(shape) ? columnsOf(shape).has(field) : SHAPES[shape]?.has(field);
  console.log(`    ${ok ? "✓ " : "⛔"} ${says.padEnd(26)} → ${path.padEnd(30)} ${owner}`);
}
console.log(`\n    ⚑ ${missing} answer(s) name a field that does not exist yet, and each says which row owns it.`);
console.log(`    ⛔ Until E2 lands, the eight go to one browser key that 1 file writes and 0 files read.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every answer names a field, no field is claimed twice, and the funnel and the map agree.\n");
process.exit(0);
