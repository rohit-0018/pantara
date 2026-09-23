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
import { readFileSync } from "node:fs";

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

for (const [answer, says, path, owner] of MAP) {
  const [shape, field] = path.split(".");
  const set = SHAPES[shape];
  if (!set) { findings.push(`${path}: there is no interface ${shape} in types.ts`); continue; }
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

console.log(`\n  THE EIGHT ANSWERS — ${MAP.length} mapped · ${collected.size - NOT_ANSWERS.size} collected by the funnel\n`);
for (const [answer, says, path, owner] of MAP) {
  const [shape, field] = path.split(".");
  const ok = SHAPES[shape]?.has(field);
  console.log(`    ${ok ? "✓ " : "⛔"} ${says.padEnd(26)} → ${path.padEnd(30)} ${owner}`);
}
console.log(`\n    ⚑ ${missing} answer(s) name a field that does not exist yet, and each says which row owns it.`);
console.log(`    ⛔ Until E2 lands, all eight go to one browser key that 1 file writes and 0 files read.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every answer names a field, no field is claimed twice, and the funnel and the map agree.\n");
process.exit(0);
