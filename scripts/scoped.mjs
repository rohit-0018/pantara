/* ─── ROUND 24 · H4 · AN ORACLE THAT CAN SEE EVERYTHING IS A LEAK ───────────

   ⛔ **THE ROW'S CHECKER: "Tag it in a society post and assert its answer
   contains nothing from outside that society. Driven to fail first by widening
   the scope and watching the check name the leak."**

   > # ⛔ **AND DRIVING IT FIRST IS WHAT FOUND THE REAL FAULT, WHICH WAS NOT WHERE THE ROW POINTED.**
   > *`rowsIn({society})` was already correct — zero ids outside the room across
   > every society and every question class, measured before a line was
   > written.* **What was wrong was `everywhere`: it returned every job in the
   > record, societies the asker had never been admitted to included, under a
   > line reading "everything your account can see" — and `/analyst` passed it.**
   > *`ROUND-15`'s eleventh fault, and the sharper half of it: everything about
   > that sentence read as rigour.*
   > ✅ **A scope may be a MEMBER now, and this gate asserts both halves.**

   ⚑ **IT READS THE PROVENANCE, NOT THE PROSE.** *Every answer carries the rows
   it came from — that is `ask.ts`'s whole claim — so the ids ARE the answer's
   sources, and a sentence is not evidence.*

   Run with or without the dev server:  npm run scoped                       */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import "./_ts.mjs";

const { answerFor, rowsIn } = await import("../src/lib/ask.ts");
const { SOCIETIES, BRICKS, MEMBERS, MEMBERSHIPS } = await import("../src/lib/seed.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* the four things it can answer, one question each */
const QUESTIONS = [
  "how much does a security audit cost",
  "who has delivered the most security work",
  "how long does security work take to fill",
  "what does a legal opinion cost",
];
const idsOf = (t) => (t.provenance ?? []).flatMap((p) => p.ids).filter((i) => /^[A-Z]{2}-\d{4}$/.test(i));

/* ─── ① EVERY SOCIETY, EVERY QUESTION: NOTHING FROM OUTSIDE THE ROOM ────── */
let asked = 0, leaked = 0;
for (const s of SOCIETIES) {
  const inside = new Set(rowsIn({ society: s.id }).map((b) => b.code));
  for (const q of QUESTIONS) {
    const t = answerFor(q, "gate", { society: s.id });
    const out = idsOf(t).filter((c) => !inside.has(c));
    asked += 1;
    if (out.length) { leaked += 1; findings.push(`${s.id} · "${q}" named ${out.length} job(s) from outside the room: ${out.slice(0, 3).join(" ")}`); }
  }
}

/* ─── ② A MEMBER SEES WHAT THEY MAY SEE, AND NOT THE ROOMS THEY ARE NOT IN ─ */
const shut = MEMBERS.map((m) => m.handle).find((h) => {
  const mine = new Set(MEMBERSHIPS.filter((x) => x.handle === h).map((x) => x.society));
  return SOCIETIES.some((s) => !mine.has(s.id) && BRICKS.some((b) => b.society === s.id));
});
let memberLeak = 0;
if (shut) {
  const mine = new Set(MEMBERSHIPS.filter((x) => x.handle === shut).map((x) => x.society));
  const visible = new Set(rowsIn({ member: shut }).map((b) => b.code));
  const hidden = BRICKS.filter((b) => b.society && !mine.has(b.society) && b.visibility !== "public"
    && b.issuer !== shut && b.holder !== shut);
  for (const b of hidden) if (visible.has(b.code)) memberLeak += 1;
  if (memberLeak) findings.push(`@${shut} can see ${memberLeak} job(s) inside rooms they are not in`);
}

/* ─── ③ AND NO SURFACE PASSES `everywhere`, WHICH IS THE FAULT THIS ROW FOUND */
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
});
const callers = walk("src")
  .filter((f) => !f.endsWith("lib/ask.ts"))
  .map((f) => ({ f, src: readFileSync(f, "utf8") }))
  .filter(({ src }) => /scope=\{?["']everywhere["']|answerFor\([^)]*["']everywhere["']/.test(src));
if (callers.length) findings.push(`${callers.length} surface(s) still ask at "everywhere": ${callers.map((c) => c.f).join(" ")}`);

/* ─── ④ AND A MODEL IS NEVER THE SOURCE OF A FIGURE ─────────────────────── */
const askSrc = readFileSync("src/lib/ask.ts", "utf8");
const reachesModel = /cut\/provider|providerFor|fetch\(/.test(askSrc);
if (reachesModel) findings.push("lib/ask.ts reaches a provider — a model may phrase and may propose, it may never be the source of a figure");

if (SELFTEST) {
  /* ⛔ THE INJURY IS THE SCOPE ITSELF: ask the same questions at `everywhere`
     and require the check to name the leak. *That is exactly the widening the
     row asks for, and it was the product's own state until this row.* */
  let caught = 0;
  for (const s of SOCIETIES) {
    const inside = new Set(rowsIn({ society: s.id }).map((b) => b.code));
    for (const q of QUESTIONS) {
      const out = idsOf(answerFor(q, "gate", "everywhere")).filter((c) => !inside.has(c));
      if (out.length) caught += 1;
    }
  }
  console.log(`\n  SELFTEST — the same ${QUESTIONS.length} questions asked at "everywhere", against every room.`);
  console.log(`  The check must name the leak.\n`);
  console.log(`  ${caught ? `✓  it did, on ${caught} of ${asked} asks — rows from outside the room in the answer's own provenance.` : "⛔  IT SAW NOTHING — the check cannot tell a scoped answer from an unscoped one."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  SCOPED — ${SOCIETIES.length} rooms × ${QUESTIONS.length} questions\n`);
console.log(`    ${leaked ? "✗" : "✓"}  ${asked - leaked} of ${asked} answers named nothing from outside the room they were asked in`);
console.log(`    ${memberLeak ? "✗" : "✓"}  @${shut ?? "?"} sees what is open, what is theirs, and the rooms they are in — and nothing else`);
console.log(`    ${callers.length ? "✗" : "✓"}  no surface asks at "everywhere"`);
console.log(`    ${reachesModel ? "✗" : "✓"}  and the Analyst reaches no model: every figure is a read of the record\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  It reads only what the asker may see, and it says which rows it read.\n");
process.exit(0);
