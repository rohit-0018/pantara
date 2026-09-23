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
   be a guess: every `<ActBtn>` must pass EXACTLY ONE of `act=` (⛔ round 23:
   a named server action — the ROW moves), `onAct=` (the surface changes) or
   `records=` (nothing moves, and the pill says so). None is a failure.
   Both is a failure too — a control cannot be both.

   ── ⛔ ROUND 23 · G7 · AND THE COUNT ONLY EVER GOES DOWN ────────────────────

   **THE END: every act in the product either writes, or declares that it does
   not. No third case — and the number declaring is a figure this gate PRINTS,
   so it can be watched falling.**

   ⛔ **A CENSUS NOBODY READS IS NOT A CENSUS, SO IT IS A RATCHET.** `CEILING`
   below is how many controls declared they change nothing on the day this was
   written. *It may be LOWERED by the commit that wires an act — and the diff on
   that line is the commit saying so. It may not be raised.* **A new control
   that declares `records` is a new thirty-seventh pill reading "nothing has
   moved yet", and the whole of round 23 exists because thirty-six of them
   accumulated without anybody counting.**

   ⚑ **THE ROUND OPENED AT 4 WRITING AND 36 DECLARING.** *The brief's own §⓪,
   derived the night it was written.*

   ⛔ **AND THE BRIEF'S PREMISE IS REFUTED HERE RATHER THAN QUIETLY PASSED OVER:
   `G7` names three families as the deliberate remainder — money (`R26`),
   verification (`R27`), and the flow engine — and they do not account for
   twenty-nine.** *Rooms, calls, introductions, the Workshop's cut and Trust &
   Safety are also unwired, and none of them is any of those three.*
   **`FOUND-NOT-FIXED.md` carries the whole list with what each would take.**
   A gate that pretended three families covered it would be the stale claim
   this repo hunts everywhere else.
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

/** ⛔ THE CEILING. Lower it in the commit that wires an act; never raise it. */
export const CEILING = 27;

/** ⛔ THE RULE, OVER ONE SOURCE — so `--selftest` can injure a string rather
 *  than the working tree. *`npm run red` refuses to start on a dirty tree for
 *  the same reason: a gate that edits `src` to prove itself is a gate that can
 *  leave `src` edited.* */
export function readSource(file, src) {
  const findings = [];
  let writes = 0, declares = 0;
  if (src.includes("<ActBtn")) {
    for (const c of calls(src)) {
      const line = src.slice(0, c.at).split("\n").length;
      const label = (c.body.match(/label=\{?["'`]([^"'`]{0,44})/) ?? [])[1] ?? "?";
      if (c.unterminated) {
        findings.push({ file, line, label, why: "could not find the end of this tag — the rule read 400 chars and stopped" });
        continue;
      }
      /* ⛔ ROUND 23 · G1 · A THIRD DECLARATION, AND IT IS THE ONE THAT WRITES.
         `act=` names a server action in `src/server/acts/`: the row moves, the
         database says so, and the pill reads the act's own sentence. *`onAct`
         stays what it always was — the SURFACE changes and nothing else — and
         the two are not the same claim.* */
      const moves = /\bact=/.test(c.body);
      const acts = /\bonAct=/.test(c.body);
      const records = /\brecords=/.test(c.body);
      const n = [moves, acts, records].filter(Boolean).length;
      if (n > 1) findings.push({ file, line, label, why: "declares more than one of act, onAct and records — it can only be one of them" });
      else if (n === 0) findings.push({ file, line, label, why: "declares none of act, onAct or records — it cannot say whether it changes anything" });
      /* ⛔ AND THE CENSUS, WHICH IS THE SAME READ. A second pass over the same
         files would be a second answer waiting to disagree with the first. */
      else if (moves || acts) writes += 1;
      else {
        declares += 1;
        const to = (c.body.match(/records=\{?["\x60]([^"\x60]{0,60})/) ?? [])[1] ?? "?";
        declaring.push({ file, line, label, to });
      }
    }
  }
  return { findings, writes, declares };
}

/** the inventory, filled by `readSource` as it reads. */
const declaring = [];

/** ⛔ THE WHOLE TREE, WHICH IS `readSource` OVER EVERY `.tsx` AND NOTHING ELSE. */
export function census() {
  declaring.length = 0;
  const findings = [];
  let writes = 0, declares = 0;
  for (const file of walk(ROOT)) {
    const r = readSource(file, readFileSync(file, "utf8"));
    findings.push(...r.findings);
    writes += r.writes; declares += r.declares;
  }
  return { findings, writes, declares, declaring: [...declaring] };
}

/** ⛔ KEPT FOR `walk.mjs` RULE 18, WHICH WANTS THE FAULTS AND NOT THE CENSUS. */
export function actFindings() { return census().findings; }

/* standalone: `npm run act` */
if (import.meta.url === `file://${process.argv[1]}`) {
  /* ⛔ THE INJURY IS A STRING, NOT THE TREE. A control that passes neither, and
     one that passes both, because "never neither and never both" is two claims
     and a selftest proving one of them proves half a rule. */
  if (process.argv.includes("--selftest")) {
    const neither = readSource("selftest.tsx", `<ActBtn kind="says" label="Do it" done="Done" />`);
    const both = readSource("selftest.tsx", `<ActBtn label="Do it" done="Done" records="a list" onAct={() => {}} />`);
    /* the ratchet's own predicate, with the ceiling injured one below today's count */
    const ceiling = census().declares > CEILING - 1;
    console.log("\n  SELFTEST — one control declaring nothing, one declaring two, and the ceiling lowered by one.\n");
    const a = neither.findings.length === 1 && /declares none/.test(neither.findings[0].why);
    const b = both.findings.length === 1 && /more than one/.test(both.findings[0].why);
    console.log(`    ${a ? "✓" : "⛔"}  a control that declares nothing is named`);
    console.log(`    ${b ? "✓" : "⛔"}  a control that declares two is named`);
    console.log(`    ${ceiling ? "✓" : "⛔"}  the ratchet fires when the ceiling is one below the count\n`);
    process.exit(a && b && ceiling ? 0 : 1);
  }

  const { findings, writes, declares, declaring: rows } = census();

  console.log(`\n  ACT — ${writes + declares} controls: ${writes} WRITE · ${declares} DECLARE THEY DO NOT\n`);
  if (rows.length) {
    /* ⛔ THE LIST IS THE POINT. A bare count is a number nobody can act on; the
       file and the row it names are where the next round starts. */
    const by = new Map();
    for (const r of rows) by.set(r.file, [...(by.get(r.file) ?? []), r]);
    for (const [file, rs] of [...by].sort((a, z) => z[1].length - a[1].length))
      console.log(`    ${String(rs.length).padStart(2)}  ${file.replace(/^src\//, "")}\n${rs.map((r) => `        "${r.label}" → ${r.to}`).join("\n")}`);
    console.log("");
  }

  if (findings.length) {
    console.log(`  18 · an act that does not declare whether it acts  (${findings.length})\n`);
    for (const f of findings) console.log(`    ${f.file}:${f.line}  "${f.label}"\n        ${f.why}`);
    console.log("");
    process.exit(1);
  }
  if (declares > CEILING) {
    console.log(`  ⛔ THE COUNT WENT UP — ${declares} controls declare they change nothing, against a ceiling of ${CEILING}.`);
    console.log(`     A new pill reading "nothing has moved yet" is a new one of the thirty-six this round exists to spend.`);
    console.log(`     Wire it, or lower nothing and raise CEILING in scripts/act.mjs with the argument in the commit.\n`);
    process.exit(1);
  }
  console.log(`  Every act declares whether it acts, and ${declares} of ${writes + declares} say they do not — ceiling ${CEILING}, and it only goes down.\n`);
}
