/* ─────────────────────────────────────────────────────────────────────────────
   RULE 18 — AN ACT DECLARES WHETHER IT ACTS.

   ⛔ WHY THIS EXISTS, IN ONE MEASUREMENT.

   On `/clerk`, pressing Accept rendered the pill

       "Accepted — the version moved and the signatures are cleared"

   and, measured immediately afterwards: version still 3, the signature row
   still present, the clause still reading 30 days when the proposal said 60,
   the page height identical to the pixel. `ActBtn` had no callback and could
   not change anything outside its own subtree. Round two of this commission
   put those buttons there, replacing two that CRASHED, and called it a fix. It
   made them quieter, not truer.

   ⛔ `walk` RULE 13 CANNOT SEE THIS. Rule 13 fails a control with no handler.
   This control has a handler. It runs, it re-renders, it writes a sentence —
   and the sentence is about a world that did not change. A dead control is
   obvious to anybody who presses it. A lying one is not, and it teaches a
   member to trust a confirmation that means nothing.

   So the check is structural rather than linguistic, because a verb list would
   be a guess: every `<ActBtn>` must pass EITHER `onAct` (the surface changes)
   OR `records=` (it does not, and the pill says so). Neither is a failure.
   Both is a failure too — a control cannot be both.
   ──────────────────────────────────────────────────────────────────────────── */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = "src";

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".tsx")) out.push(p);
  }
  return out;
}

/* Find each `<ActBtn` and take the source up to the tag that closes it, so a
   multi-line call is read whole. Depth-count `<` and `>` outside strings would
   be the thorough way; every call in this repo ends at the first `/>` or
   `</ActBtn>`, and the check asserts that rather than assuming it. */
function calls(src) {
  const out = [];
  let i = 0;
  while ((i = src.indexOf("<ActBtn", i)) !== -1) {
    const selfClose = src.indexOf("/>", i);
    const pairClose = src.indexOf("</ActBtn>", i);
    const end = pairClose !== -1 && pairClose < selfClose ? pairClose + 9 : selfClose + 2;
    if (end < 2) { out.push({ at: i, body: src.slice(i, i + 400), unterminated: true }); break; }
    out.push({ at: i, body: src.slice(i, end) });
    i = end;
  }
  return out;
}

export function actFindings() {
  const findings = [];
  for (const file of walk(ROOT)) {
    const src = readFileSync(file, "utf8");
    if (!src.includes("<ActBtn")) continue;
    for (const c of calls(src)) {
      const line = src.slice(0, c.at).split("\n").length;
      const label = (c.body.match(/label=\{?["'`]([^"'`]{0,44})/) ?? [])[1] ?? "?";
      if (c.unterminated) {
        findings.push({ file, line, label, why: "could not find the end of this tag — the rule read 400 chars and stopped" });
        continue;
      }
      const acts = /\bonAct=/.test(c.body);
      const records = /\brecords=/.test(c.body);
      if (acts && records) findings.push({ file, line, label, why: "declares BOTH onAct and records — it cannot be both" });
      else if (!acts && !records) findings.push({ file, line, label, why: "declares neither onAct nor records — it cannot say whether it changes anything" });
    }
  }
  return findings;
}

/* standalone: `node scripts/act.mjs` */
if (import.meta.url === `file://${process.argv[1]}`) {
  const findings = actFindings();
  if (findings.length) {
    console.log(`\n  18 · an act that does not declare whether it acts  (${findings.length})\n`);
    for (const f of findings) console.log(`    ${f.file}:${f.line}  "${f.label}"\n        ${f.why}`);
    console.log("");
    process.exit(1);
  }
  console.log("  18 · every act declares whether it acts.");
}
