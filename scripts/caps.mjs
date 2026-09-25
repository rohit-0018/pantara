/* ─── ROUND 38 · N2 · EVERY NUMERIC CAP IN THE TREE, AND WHAT KIND IT IS ────

   ⛔ **THE ROW'S (a): "One file in the tree names every numeric cap and its
   class — editorial or wall — and nothing outside that file decides."**

   > # ⛑ **AND THE TREE ANSWERS WITH A THIRD KIND THE ROW DID NOT HAVE.**
   > *Driven: 200 typed caps in `src/`, and some of them are not caps on a LIST
   > at all — `n.body.slice(0, 120)`, `last?.body.slice(0, 90)`,
   > `asked.slice(0, 40)`. **A truncation of one string is neither editorial nor
   > a wall**, and classing it either way would be a false statement about what a
   > member can reach.* **So there are three classes and the third is named.**

   ⚑ **THE PRECEDENT IS `src/lib/db/limit.ts`, IN ITS OWN WORDS:** *"A limit
   typed at its call site is a limit nobody can compare against the one beside
   it."* **Same shape, one type over.**

   ⛔ **THE KEY IS `file:n:index`, NOT A LINE NUMBER.** *A line number is a fact
   the tree moves past on any commit — this brief opens by proving five of its
   own citations had drifted. The index is the nth cap of that size in that
   file, which survives everything except adding or removing one.*

     npm run caps            the census
     npm run caps --gate     one undeclared cap fails                         */
import { readdirSync, statSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const GATE = process.argv.includes("--gate");
const WRITE = process.argv.includes("--write");

/* ⛔ THE WALLS, NAMED BY HAND, BECAUSE NOTHING ELSE CAN TELL THEM APART.
   *A list of rows a member reads, that can hold more than the cap, with nothing
   on the page reaching past it. Everything not named here and not matching a
   text pattern is EDITORIAL — a deliberate few beside what explains them.*
   ⛑ **This set is the judgement `N2`(a) asks for, and it is one list rather
   than 201 opinions spread over 94 files.** */
const WALL = new Set([
  "src/app/block/[id]/page.tsx:30:0", "src/app/consensus/page.tsx:12:0",
  "src/app/life/page.tsx:24:0", "src/app/life/[handle]/page.tsx:12:0",
  "src/app/market/[lens]/page.tsx:40:0", "src/app/market/[lens]/page.tsx:40:1",
  "src/app/market/[lens]/page.tsx:60:0", "src/app/market/[lens]/page.tsx:60:1",

  /* ⛑ `…:24:0` ON BOTH MARKET PAGES IS NOT A WALL: `MoreWall` opens 24 → the
     cap on a press and has since round 14, so the 24 is the first half of a
     control rather than the end of a list. *Classing it a wall would have
     demanded a second way past the same rows.* */
  "src/app/race/page.tsx:12:0", "src/app/race/page.tsx:10:0", "src/app/race/page.tsx:10:1",
  "src/app/race/page.tsx:14:0", "src/app/race/page.tsx:5:0",
  "src/app/record/[handle]/page.tsx:6:0", "src/app/record/[handle]/page.tsx:6:1",
  /* ⛔ AND `record:8:*` IS GONE FROM THIS SET, WHICH IS THE KEY'S KNOWN FLAW
     BITING. *`file:n:index` survives everything except adding or removing a cap
     of the same size in the same file — and laddering `accepted.slice(0, 8)`
     removed one, so the CHART that was `8:1` became `8:0` and inherited the
     wall classification from the list that had just stopped being one.*
     ⛑ **The ceiling did not catch it, because the count went DOWN.** *A ratchet
     that only watches the total cannot see one entry taking another's place.*
     ⚑ *A stabler key would hash the source line — and that moves on any edit,
     which is worse. The honest mitigation is that `--write` reprints the
     classification every run, so a wrong one is visible in the diff.*
  ⛑ `…:8:1` WAS A CHART, NOT A LIST — the top eight domains by count, fed to
     `<Columns>`. *A bar chart with twelve bars is a different chart, and the
     row's own definition of editorial is "a deliberate few beside something
     that explains them".* */
  "src/app/societies/page.tsx:8:1",
  "src/app/society/[id]/page.tsx:6:0", "src/app/society/[id]/page.tsx:6:1",
  "src/app/society/[id]/page.tsx:14:0", "src/app/society/[id]/page.tsx:5:0",
  "src/app/venture/[id]/page.tsx:6:0",
  "src/app/wire/page.tsx:7:0", "src/app/work/page.tsx:36:0",
  "src/app/workroom/page.tsx:12:0", "src/app/workroom/page.tsx:6:0", "src/app/workroom/page.tsx:3:0",
  "src/app/money/[view]/page.tsx:6:0", "src/app/money/[view]/page.tsx:4:0",
  "src/app/money/page.tsx:6:0", "src/app/money/page.tsx:6:1", "src/app/money/page.tsx:4:1",
  "src/app/pair/[handle]/page.tsx:6:0", "src/app/premium/page.tsx:6:0",
  /* ⛑ AND `Export:18` LEAVES THIS SET HAVING BEEN ANSWERED RATHER THAN
     RECLASSIFIED. *It keeps its eighteen — the table is readable at that size —
     and now states "18 of N parties" with a control that shows all of them. A
     cap with a way past and a total is a deliberate few, which is what
     editorial means here.* */
  /* ─── ⛑ SIX COMPONENT CAPS RECLASSIFIED, AND THIS IS THE JUDGEMENT (a) ASKS
     FOR RATHER THAN A RETREAT FROM IT ────────────────────────────────────────

     *The first pass called them walls on the strength of the word `slice`. Read
     in context, each one shows a deliberate few BESIDE A SENTENCE THAT STATES
     THE TOTAL — which is the row's own definition of editorial, and the thing
     the file exists to make statable.*

     · `Holding` prints "{outside} of {behind.length}" directly under its five.
     · `Waiting` says "with N jobs behind it" in the prose above its four.
     · `Frozen`'s sub-line quotes the whole count above its six.
     · `lenses` carries a `note` per group — "N jobs pay partly in …" — above its eight.
     · `WhereYouArePaid` lists a member's payout destinations, of which they have one or two.
     · `MarketSwipe` is a DECK you swipe through, not a list with a hidden tail.
     · `Wall.tsx`'s 40 is the fallback when a caller passes no `limit` — a default, not a decision.

     ⛔ **AND THE ONE THAT STAYS IS `Export`:** *an export that silently drops
     parties is the only one of the eight where what is missing cannot be seen
     from the screen.* */
]);
const classOf = (key, src, n) =>
  WALL.has(key) ? { kind: "wall", why: "rows a member reads, and there can be more" }
  : /toISOString\(\)\.slice|\.hash\.|uuidv7|`p-live-|`m-live-|`ms-|`dm-|replace\(\/\[\^a-z0-9\]|String\(name|\.replace\(\/\\D/.test(src)
    ? { kind: "text", why: "an id, a hash or a label cut to length" }
  : /\.(body|title|name|bio|brief|says|preview|text|label|handle|why|headline|detail|blurb|objective|note|reason)\b[^)]*\.slice\(0, *\d+\)/.test(src) || n >= 75
    ? { kind: "text", why: "a string cut short, not a list" }
  : { kind: "editorial", why: "a deliberate few, beside what explains them" };
const files = [];
(function walk(d) {
  for (const e of readdirSync(d)) {
    const f = join(d, e);
    if (statSync(f).isDirectory()) { walk(f); continue; }
    /* ⛔ THE DECLARATION FILE IS NOT PART OF THE POPULATION. *Driven: the
       census read the examples in `caps.ts`'s own header and reported three
       undeclared caps that are prose — the instrument describing itself, which
       is `ROUND-19` §③'s fault where 862 of 876 findings were exactly this.* */
    if (f === join("src", "lib", "caps.ts")) continue;
    if (/\.tsx?$/.test(e)) files.push(f);
  }
})("src");

/* every `.slice(0, N)` in the tree, with what it is sliced off and the line it
   sits on — the line is for a HUMAN to read, never for the key */
const found = [];
for (const f of files.sort()) {
  const lines = readFileSync(f, "utf8").split("\n");
  const seen = new Map();
  lines.forEach((line, i) => {
    /* ⛔ A CAP IN A COMMENT IS NOT A CAP. *`house.ts` explains a cap it no
       longer has, in prose, and the census counted it.* */
    if (/^\s*(\*|\/\/|--)/.test(line)) return;
    for (const m of line.matchAll(/([A-Za-z0-9_.?\[\]]*)\.slice\(0, *(\d+)\)/g)) {
      const n = Number(m[2]);
      const k = `${n}`;
      const idx = (seen.get(k) ?? 0);
      seen.set(k, idx + 1);
      found.push({ key: `${f}:${n}:${idx}`, file: f, n, idx, on: m[1], line: i + 1, src: line.trim().slice(0, 96) });
    }
  });
}

if (WRITE) {
  /* ⛔ ONE SCANNER, NOT TWO. *The first version generated the file with a
     second script whose comment rule differed by one character, and the two
     disagreed by three caps — a declaration file and a census that cannot agree
     is worse than neither.* */
  const head = readFileSync("src/lib/caps.ts", "utf8").split("export const CAPS")[0];
  const body = found.map((c) => {
    const k = classOf(c.key, c.src, c.n);
    return `  ${JSON.stringify(c.key)}: { kind: ${JSON.stringify(k.kind)}, why: ${JSON.stringify(k.why)} },`;
  }).join("\n");
  writeFileSync("src/lib/caps.ts", `${head}export const CAPS: Record<string, { kind: CapKind; why: string }> = {\n${body}\n};\n`);
  console.log(`  wrote src/lib/caps.ts · ${found.length} caps`);
}

let DECLARED = {};
try { ({ CAPS: DECLARED } = await import("../src/lib/caps.ts")); }
catch { DECLARED = {}; }

const undeclared = found.filter((c) => !DECLARED[c.key]);
const stale = Object.keys(DECLARED).filter((k) => !found.some((c) => c.key === k));
const by = (kind) => found.filter((c) => DECLARED[c.key]?.kind === kind);

console.log(`\n  CAPS — ${found.length} numeric caps across ${new Set(found.map((c) => c.file)).size} files\n`);
for (const kind of ["wall", "editorial", "text"])
  console.log(`    ${String(by(kind).length).padStart(4)}  ${kind.padEnd(10)} ${kind === "wall" ? "a member cannot reach past it — it needs a way past and a total" : kind === "editorial" ? "a deliberate few, beside something that explains them" : "a truncation of one string, not a list at all"}`);
console.log(`    ${String(undeclared.length).padStart(4)}  undeclared`);
if (stale.length) console.log(`    ${String(stale.length).padStart(4)}  declared and no longer in the tree`);
console.log("");

if (!GATE) {
  for (const c of undeclared.slice(0, 40)) console.log(`    ${c.key}\n        ${c.src}`);
  if (undeclared.length > 40) console.log(`    … and ${undeclared.length - 40} more`);
  console.log("");
  process.exit(0);
}

/* ─── ⛔ THE CEILING, AND IT ONLY EVER GOES DOWN ────────────────────────────

   *A wall that gets a way past stops being a typed cap at all — `rows.slice(0,
   12)` becomes `rows.slice(0, open.cap)` — so it leaves this census by itself.*
   **That makes the number below a ratchet rather than a report**, which is
   `npm run act`'s shape and round 26's `npm run me`.
   ⛔ **IT MAY BE LOWERED BY THE COMMIT THAT GIVES A WALL A WAY PAST, AND THE
   DIFF ON THIS LINE IS THAT COMMIT SAYING SO. IT MAY NOT BE RAISED.** */
/* ⛔ ZERO, AND IT MAY NOT GO UP. *Every cap on a list a member reads either has
   a way past it or is a deliberate few beside a sentence stating its total.*
   **A new list that ends at a number somebody typed fails this gate.** */
const CEILING = 0;

const findings = [];
if (by("wall").length > CEILING) findings.push(`⛔ ${by("wall").length} walls against a ceiling of ${CEILING} — a new list ends at a number somebody typed, and a member cannot get past it`);
if (undeclared.length) findings.push(`⛔ ${undeclared.length} cap(s) decide what a member can reach and are named nowhere: ${undeclared.slice(0, 3).map((c) => c.key).join(" · ")}`);
if (stale.length) findings.push(`⛔ ${stale.length} declared cap(s) are no longer in the tree: ${stale.slice(0, 3).join(" · ")} — a declaration nobody can reach is a claim about code that is gone`);
if (findings.length) { console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`); process.exit(1); }
console.log(`  Every numeric cap is named, and ${by("wall").length} wall(s) remain of the ${CEILING} this ceiling allows.\n`);
process.exit(0);
