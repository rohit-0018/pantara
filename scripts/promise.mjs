/* ─── ROUND 33 · R-INBOX-TRUTH · NO CONTROL PROMISES A TELLING ──────────────

   ⛔ **THE ROW'S END:** *"each of the ten controls either tells the person it
   names, or stops saying it will. **Both are honest closes.** A sentence on one
   of those ten that is false is not."*

   > # ⛔ **THE CLOSE TAKEN WAS THE SECOND, AND IT IS THE ONE THE ROW PUT FIRST IN ITS OWN SENTENCE.**
   > *Wiring ten controls to acts that do not exist is a round, not a row. What
   > every one of them now says is what actually happens.*

   ⛔ **AND THIS GATE IS SO NOBODY WRITES THE ELEVENTH.** *A control with no
   `act=` cannot tell anybody anything: it writes nothing. So a control with no
   `act=` whose copy says a second person is told is false by construction, and
   that is checkable without opening a browser.*

   ⚑ **IT READS THE ELEMENT, NOT THE LINE.** *`BRIEF-33`'s own warning: line
   numbers moved twice while the brief was being written, and two elements share
   one line in `society/[id]`.*

     npm run promise                                                        */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) ? [p] : [];
});

/* ⛔ WHAT COUNTS AS PROMISING A TELLING. *Narrow on purpose: "records the
   admin trail" is a place, "the applicant is told" is a person learning
   something.* */
const TELLS = /\b(is|are) told\b|\btheir inbox\b|\b\w+'s inbox\b|\bthey are told\b|\bto be told\b/i;

const findings = [];
let scanned = 0, actless = 0;
for (const f of walk("src")) {
  const src = readFileSync(f, "utf8");
  const parts = src.split("<ActBtn");
  for (let i = 1; i < parts.length; i++) {
    scanned++;
    const end = parts[i].indexOf("/>");
    const el = parts[i].slice(0, end === -1 ? 600 : end);
    if (/\bact=/.test(el)) continue;      /* it acts; it may promise */
    actless++;
    const hit = el.match(TELLS);
    if (!hit) continue;
    const line = src.slice(0, src.indexOf(parts[i])).split("\n").length;
    findings.push(`⛔ ${f}:${line} — a control with no \`act=\` says “${hit[0]}”. It writes nothing, so nobody is told.`);
  }
}

/* ⛔ AND THE FOUR OUTSIDE `ActBtn`, WHICH ARE COPY IN TWO LIBRARIES. */
for (const f of ["src/lib/acts.ts", "src/components/Composer.tsx"]) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/^.*(records|lands|what):\s*"[^"]*inbox[^"]*".*$/gm)) {
    findings.push(`⛔ ${f}:${src.slice(0, m.index).split("\n").length} — declares a telling into an inbox: ${m[0].trim().slice(0, 90)}`);
  }
}

const t = (b) => (b ? "✓" : "✗");
console.log(`\n  PROMISE — every control that cannot act, and what it claims\n`);
console.log(`    ${t(!findings.length)}  ⛔ none of the ${actless} act-less controls says anybody is told`);
console.log(`       ${scanned} \`ActBtn\` in the tree, ${scanned - actless} of them wired to an act\n`);
console.log(`    ⚑ FIVE act-less controls DO name a second person and are deliberately out of this`);
console.log(`      check, because two rows of FOUND-NOT-FIXED.md own them as a \`calls\` table and a`);
console.log(`      human queue — they name a person without claiming that person is TOLD.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  No control promises a telling that does not happen.\n");
process.exit(0);
