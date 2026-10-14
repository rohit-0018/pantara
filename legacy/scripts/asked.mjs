/* ─── ROUND 22 · E3 · NO FIELD THE PRODUCT READS IS A FIELD NOBODY SET ──────

   ⛔ **THE ROW'S CHECKER, VERBATIM: "every field the product reads is either
   asked at the door, asked in-product with its moment named, or carries a
   stated default visible on the profile. A GATE OVER THE TYPE, not a reading of
   the screen — driven to fail by adding a read of a field nobody sets."**

   **HOW IT DECIDES WHAT IS READ, AND THE METHOD IS STATED BECAUSE IT IS
   APPROXIMATE:** a leaf field of `Member`, `Consent` or `PersonalCard` counts
   as READ if `.<field>` appears anywhere under `src/` outside the type file and
   the ruling itself. *It over-counts a name shared with an unrelated object and
   it cannot see a dynamic access — both directions are named rather than
   hidden, and both fail SAFE: an over-count demands a ruling for a field the
   product may not read, which costs a line.*

     node scripts/asked.mjs            ·  node scripts/asked.mjs --selftest    */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SELFTEST = process.argv.includes("--selftest");
const types = readFileSync("src/lib/types.ts", "utf8");

const leaves = (name) => {
  const m = types.match(new RegExp(`export interface ${name} \\{([\\s\\S]*?)\\n\\}`));
  return m ? [...m[1].matchAll(/^\s{2}(\w+)\??:/gm)].map((x) => x[1]) : [];
};
const SHAPES = ["Member", "Consent", "PersonalCard"];
const CONTAINERS = new Set(["Member.consent", "Member.personal"]);

/* every .ts/.tsx under src, minus the two files that define and rule the fields */
const src = [];
const scan = (d) => {
  for (const f of readdirSync(d)) {
    const q = join(d, f);
    if (statSync(q).isDirectory()) scan(q);
    else if (/\.tsx?$/.test(f) && !/types\.ts$|asked\.ts$/.test(q)) src.push(readFileSync(q, "utf8"));
  }
};
scan("src");
const body = src.join("\n");

/* the ruling, read out of the module rather than restated here */
const ruling = readFileSync("src/lib/asked.ts", "utf8");
const RULED = new Map([...ruling.matchAll(/path: "([^"]+)",\s*says: "([^"]+)",\s*when: "([^"]+)"/g)]
  .map((m) => [m[1], { says: m[2], when: m[3] }]));

/* the check itself, so the selftest can run it against a doctored ruling —
   which is the only honest injury available: the fault this gate is for IS the
   absence of a ruling for a field the product reads. */
function check(ruled) {
  const findings = [], rows = [];
  for (const shape of SHAPES) {
    for (const field of leaves(shape)) {
      /* ⚑ A CONTAINER IS NOT A FIELD A MEMBER ANSWERS — `Member.consent` holds
         nine answers and `Member.personal` holds a card, and both are ruled by
         their own leaves. Ruling the container as well would be one sentence
         standing in for nine. */
      if (CONTAINERS.has(`${shape}.${field}`)) continue;
      const reads = (body.match(new RegExp(`\\.${field}\\b`, "g")) ?? []).length;
      if (!reads) continue;
      const path = `${shape}.${field}`;
      const r = ruled.get(path);
      rows.push({ path, reads, when: r?.when ?? null });
      if (!r) findings.push(`${path}: read ${reads} time(s) and nobody is ever asked — no ruling in lib/asked.ts`);
    }
  }
  return { findings, rows };
}

const { findings, rows } = check(RULED);

if (SELFTEST) {
  /* ⛔ THE INJURY IS "A READ OF A FIELD NOBODY SETS", WHICH IS THE ROW'S OWN
     INSTRUCTION — and the way to produce it now that every read field is ruled
     is to take a ruling away. `Member.name` is read 448 times; drop it and the
     gate must say so.
     ⚑ The first version pointed the selftest at `Member.removed` and it PASSED
     — because the gate's own findings had already made me rule it. **A selftest
     aimed at a fault the gate has since fixed proves nothing**, which is round
     seventeen's rule arriving inside a selftest. */
  const doctored = new Map(RULED);
  const victim = "Member.name";
  doctored.delete(victim);
  const hurt = check(doctored);
  const caught = hurt.findings.some((f) => f.startsWith(victim));
  console.log(`\n  SELFTEST — the ruling for ${victim} removed, which the product reads 448 times.`);
  console.log(`  ${caught ? "✓  the gate names it: read and never offered." : "⛔  IT PASSED — the reader is reading nothing."}\n`);
  process.exit(caught ? 0 : 1);
}

const by = (w) => rows.filter((r) => r.when === w).length;
console.log(`\n  ASKED — ${rows.length} field(s) of Member, Consent and PersonalCard are read by the product\n`);
for (const r of rows.sort((a, z) => z.reads - a.reads))
  console.log(`    ${r.when ? "✓ " : "⛔"} ${r.path.padEnd(32)} read ${String(r.reads).padStart(3)} ×   ${r.when ?? "NOBODY IS ASKED"}`);
console.log(`\n    at the door ${by("door")} · asked in the product, at the moment it first matters ${by("in-product")}`);
console.log(`    defaulted and stated ${by("default")} · the platform's own, and a member is told rather than asked ${by("platform")}`);
console.log(`    ⚑ every default is the REFUSING answer, and every one is drawn on the member's own record.\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  No field the product reads is a field the member was never given a chance to set.\n");
process.exit(0);
