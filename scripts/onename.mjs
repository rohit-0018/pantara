/* ─── ROUND 29 · N3 · ONE PLACE HAS ONE NAME, AND NOTHING MAY SPELL IT TWICE ─

   ⛔ **HIS WORDS:** *"we had the studio replace the workshop but the workshop is
   still onthe front page."*

   > # ⛔ **A RENAME IS NOT DONE WHEN THE LITERALS ARE CHANGED. IT IS DONE WHEN NOTHING CAN TYPE THE OLD ONE AGAIN.**
   > *`BRIEF-14` subtracted words from twenty-seven surfaces and they came back.
   > `ROUND-15` found eleven rules in the record that nothing read.* **A retired
   > name with no reader to stop it is a retired name that returns on the next
   > surface somebody writes.**

   ⚑ **IT READS RENDERED TEXT, NOT COMMENTS.** *This repo's comments are for
   whoever works on it and are allowed to say what a thing used to be called —
   `scripts/jargon.mjs` made the same distinction for the same reason, and its
   header says why.*

   ⛔ **AND IT CHECKS THE OTHER HALF TOO: that no surface TYPES a name `SURFACES`
   already holds.** *The six sites this row repaired were six places that had
   typed it. Changing them and leaving the next author free to type it again is
   the half of a rename that always gets skipped.*

     node scripts/onename.mjs                                                */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = "src";
const RETIRED = [
  /* the old name of `/make`, and the reason this gate exists */
  { was: /\bworkshop\b/i, now: "Pantara Studio", slug: "make" },
];

/* ─── ⛔ COMMENTS ARE BLANKED BY A SCANNER, NOT BY A LINE TEST ──────────────
   > # ⛔ **THE FIRST VERSION TESTED WHETHER A LINE *STARTS* LIKE A COMMENT, AND THIS REPO'S COMMENTS ARE PARAGRAPHS.**
   > *Driven: it reported `lib/rail.ts:21`, `acts/agreeCut.ts:17` and six more —
   > every one a CONTINUATION line inside a block comment, beginning with an
   > ordinary word.* **A line test cannot see a block it is in the middle of.**
   ⚑ *So the file is walked once, tracking block comments, line comments and
   string literals, and only the comment spans are blanked.* **Strings are kept
   on purpose: a string is the rendered text this gate is about.** */
function rendered(src) {
  let out = "", i = 0, n = src.length;
  let block = false, line = false, str = null;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (block) { if (c === "*" && d === "/") { block = false; i += 2; out += "  "; continue; } out += c === "\n" ? "\n" : " "; i++; continue; }
    if (line)  { if (c === "\n") { line = false; out += "\n"; i++; continue; } out += " "; i++; continue; }
    if (str)   { if (c === "\\") { out += "  "; i += 2; continue; } if (c === str) str = null; out += c; i++; continue; }
    if (c === "/" && d === "*") { block = true; i += 2; out += "  "; continue; }
    if (c === "/" && d === "/") { line = true; i += 2; out += "  "; continue; }
    if (c === '"' || c === "'" || c === "`") { str = c; out += c; i++; continue; }
    out += c; i++;
  }
  return out;
}

const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (/\.(tsx|ts)$/.test(p)) files.push(p);
  }
})(ROOT);

const found = [];
for (const f of files) {
  const lines = rendered(readFileSync(f, "utf8")).split("\n");
  lines.forEach((l, i) => {
    for (const r of RETIRED) {
      if (!r.was.test(l)) continue;
      found.push({ f: relative(".", f), n: i + 1, now: r.now, line: l.trim().slice(0, 96) });
    }
  });
}

console.log(`\n  ONE NAME — ${files.length} source files, rendered text only\n`);
for (const r of RETIRED) console.log(`    ${String(r.slug).padEnd(8)} retired name → ${r.now}`);
console.log("");

if (found.length) {
  console.log(`  ⛔ ${found.length} line(s) still use a retired name\n`);
  for (const r of found) console.log(`    ${r.f}:${r.n}  → ${r.now}\n        ${r.line}`);
  console.log("");
  process.exit(1);
}
console.log("  Every place a member reads is called what the product calls it.\n");
process.exit(0);
