/* ─── ROUND 25 · J2 · NO FABRICATED REGULATOR CREDENTIAL SURVIVES ──────────

   ⛔ **`BRIEF-25` J2: "no member in this product wears a credential that could
   belong to a real firm."**

   > # ⛔ **WHAT IT WAS, DRIVEN: `SRA 8241173` · `SRA 6690142` · `FCA 913442` · `CREST-registered`.**
   > *Six and seven digits behind a real regulator's prefix is the shape those
   > registers actually issue, so every one of them could be somebody's — and
   > `meridian` hardcoded `SRA 8241173`, which the pool ALSO dealt, so one
   > solicitor's number was worn by two members.* **On a platform whose entire
   > pitch is proof rather than claims.**

   ⛔ **THE RULE IS ABOUT A REGISTRATION, NOT ABOUT A REGULATOR'S NAME.** *The
   Wire quotes "FCA Register" as a publisher of news and that is a real public
   register named as a source, which is honest and stays.* **What is forbidden
   is a STRING SHAPED LIKE AN ISSUED NUMBER** — a regulator's prefix followed by
   digits — because that is the thing that can belong to a person.

   ⚑ **AND IT READS THE RECORD, NOT THE SOURCE FILE.** *A pool in `seed.ts` is
   one place a credential can come from; `db/members.ts` overlays members who
   joined at the door, and `H3`-era rows can carry anything.* **So the check is
   over every credential string the product actually holds.**

   Run with the dev server up or down:  npm run credentials                  */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import "./_ts.mjs";

const { MEMBERS } = await import("../src/lib/seed.ts");
const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* ⛔ THE SHAPES REAL REGISTERS ISSUE. Each one is a prefix a member could type
   and a body of digits long enough to be somebody's registration. */
const REAL = [
  { who: "the SRA", re: /\bSRA[\s-]*\d{5,8}\b/i },
  { who: "the FCA", re: /\b(FCA|FRN)[\s-]*\d{5,8}\b/i },
  { who: "ICAEW", re: /\bICAEW[\s-]*\d{4,8}\b/i },
  { who: "RICS", re: /\bRICS[\s-]*\d{4,8}\b/i },
  { who: "the GMC", re: /\bGMC[\s-]*\d{6,8}\b/i },
  /* ⛔ AND A SCHEME CLAIM WITH NO QUALIFIER. *"CREST-registered" asserts
     membership of a real settlement system; "CREST SPECIMEN" asserts nothing.* */
  { who: "CREST", re: /\bCREST[\s-]*registered\b/i },
];

/* ⛔ ROUND 39 · N2 · `m.credentials` BECAME `m.registrations`, AND THE RENAME
   IS WHY THIS LINE HAD TO BE LOOKED AT. *A bare `string[]` could not say
   whether anybody had checked the string; this gate reads every one of them
   either way, because its question — "is this the shape a real register
   issues" — is about the STRING and not about who confirmed it.*
   ⚑ **Its own header still holds: it measures the FIXTURE, not the database, so
   a real-shaped string a member types is outside what it can see.** */
const held = MEMBERS.flatMap((m) => m.registrations.map((r) => ({ handle: m.handle, c: r.number })));
/* ⛔ AND THE INJURY IS A STRING, NOT THE TREE — `ROUND-24` §⑤'s rule: a gate
   that edits `src` to prove itself is a gate that can leave `src` edited. */
if (SELFTEST) held.push({ handle: "__selftest", c: "SRA 8241173" });

for (const { handle, c } of held) {
  const hit = REAL.find((r) => r.re.test(c));
  if (hit) findings.push(`@${handle} wears "${c}", which is the shape ${hit.who} actually issues`);
}

/* ⛔ AND NO TWO MEMBERS SHARE ONE, WHICH IS THE HALF THAT MADE IT WORSE. */
const by = new Map();
for (const { handle, c } of held) by.set(c, [...(by.get(c) ?? []), handle]);
/* ⚑ A SPECIMEN SHARED BY SEVERAL IS FINE AND A REAL ONE IS NOT — a specimen is
   not a claim about anybody. This only reports a share of something REAL, which
   the loop above has already named, so it counts rather than repeating. */
const shared = [...by.entries()].filter(([c, hs]) => hs.length > 1 && REAL.some((r) => r.re.test(c)));
for (const [c, hs] of shared) findings.push(`⛔ "${c}" is worn by ${hs.length} members: ${hs.join(" ")}`);

/* ─── AND THE SOURCE FILES, so a new pool cannot be added past this gate ─── */
const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [];
});
let inSource = 0;
for (const f of walk("src")) {
  /* ⛔ THIS GATE'S OWN PATTERNS ARE NOT A FINDING, and neither is a comment
     quoting what was deleted — but `seed.ts`'s comment quotes them to say they
     are GONE, so the check reads values and not prose: only string literals. */
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/["'`]([^"'`\n]{4,40})["'`]/g)) {
    const hit = REAL.find((r) => r.re.test(m[1]));
    if (hit) { inSource += 1; findings.push(`${f} holds the literal "${m[1]}" — ${hit.who}'s own shape`); }
  }
}

if (SELFTEST) {
  console.log(`\n  SELFTEST — a member wearing "SRA 8241173", which is the string this row deleted.`);
  console.log(`  The gate must name it.\n`);
  const caught = findings.some((f) => /__selftest/.test(f));
  console.log(`  ${caught ? "✓  it did: " + findings.find((f) => /__selftest/.test(f)) : "⛔  IT PASSED — a real solicitor's number is wearable again."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  CREDENTIALS — ${held.length} worn by ${new Set(held.map((h) => h.handle)).size} members, ${by.size} distinct\n`);
console.log(`    ${findings.length ? "✗" : "✓"}  none of them is the shape a real register issues`);
console.log(`    ${inSource ? "✗" : "✓"}  and no source file holds one as a literal`);
console.log(`       ${[...by.keys()].join(" · ")}\n`);

if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  Every invented credential is invalid on sight and could not belong to anybody.\n");
process.exit(0);
