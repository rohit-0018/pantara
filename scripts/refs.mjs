/* ─── ROUND 21 · D2 · EVERY CROSS-ENTITY REFERENCE, ENUMERATED AND CLASSED ───

   ⛔ **THE ROW'S FIRST JOB IS TO FINISH THE COUNT, NOT TO TRUST THE BRIEF'S.**
   *It walked fifteen kinds and reported 4,629 with its population attached, and
   said plainly that a cold reader put the real total far higher.* **Driven:
   `src/lib/types.ts` carries 73 candidate reference fields across 41
   interfaces.** *This file resolves them and reports its own number.*

   ⛔ **AND AN EMPTY RESULT IS A HYPOTHESIS; SO IS A CLEAN ONE.** Every kind
   resolves against the collection it names, and a kind that resolves 0 of 0 is
   reported as UNUSED rather than as passing.

   ── THE FOUR CLASSES, AND EVERY KIND LANDS IN EXACTLY ONE ─────────────────

   **CONSTRAINED** — becomes a foreign key in a row of THIS round.
   **DEFERRED**    — real, stored, and its owning table arrives in a later round.
   **COMPUTED**    — it cannot be a key in any round and must not pretend to be.
   **PROSE**       — not a reference at all.

   ⚑ **THE OWNER COLUMN IS THE POINT.** *Routing is not delivery: a key routed
   to a row that does not claim it is lost.* **`--gate` searches each owning
   row's own text in the LIVE brief for the claim and names any that is silent.**
                                                                              */
import "./_ts.mjs";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const S = await import("../src/lib/seed.ts");
const C = await import("../src/lib/content.ts");

const has = (set) => (v) => v !== undefined && v !== null && v !== "" && set.has(String(v));
const setOf = (rows, key) => new Set(rows.map((r) => String(r[key])));

const MEMBERS = setOf(S.MEMBERS, "handle");
const JOBS = setOf(S.BRICKS, "code");
const PROJECTS = setOf(S.BLOCKS, "id");
const VENTURES = setOf(S.VENTURES, "id");
const SOCIETIES = setOf(S.SOCIETIES, "id");
const ROOMS = setOf(C.THREADS, "id");
const POSTS = setOf(C.POSTS, "id");
const CALLS = setOf(C.CALLS, "id");

/** one row per reference KIND: where it lives, what it points at, its class. */
const KINDS = [
  /* ── CONSTRAINED: the tables this round creates ───────────────────────── */
  ["Post.author",        C.POSTS, "author",   MEMBERS,   "CONSTRAINED", "D3"],
  ["Post.brick",         C.POSTS, "brick",    JOBS,      "CONSTRAINED", "D3"],
  ["Post.block",         C.POSTS, "block",    PROJECTS,  "CONSTRAINED", "D3"],
  ["Post.venture",       C.POSTS, "venture",  VENTURES,  "CONSTRAINED", "D3"],
  ["Post.person",        C.POSTS, "person",   MEMBERS,   "CONSTRAINED", "D3"],
  ["Post.parent",        C.POSTS, "parent",   POSTS,     "CONSTRAINED", "D3"],
  ["Post.audience",      C.POSTS, "audience", SOCIETIES, "CONSTRAINED", "D3"],
  ["Post.likes[]",       C.POSTS, "likes",    MEMBERS,   "CONSTRAINED", "D7"],
  /* ⛔ ROUND 21 · D6 · THE ONE KIND WHOSE POPULATION IS NOT IN THE RECORD.
     `post_refs` holds what a MEMBER named — 0 in the generated record by
     construction, because the record contains no `@` of any kind, which is the
     defect `D6` exists to fix. It is enumerated here anyway: `D2`'s contract is
     that no reference kind is in NO class, and `S21b` is what happens when a
     kind is left out because it happens to be empty today. **Its checker is
     `npm run db:mentions`, which reads the database this gate cannot open.** */
  ["Post.refs[] (post_refs)", C.POSTS, "refs", MEMBERS, "CONSTRAINED", "D6"],

  /* ── DEFERRED: real, stored, owning table in a later round ────────────── */
  /* ⛔ ROUND 23 · G1b · BUILT. `S21d` named this debt in round 21 so the round
     that owns it would inherit a named thing rather than a surprise — 2,847
     references, 61.5% of the whole walk, and they are real keys onto
     `members(id)` now. **The class moves with the work, which is the only way a
     map stays true.** */
  ["Brick.issuer",       S.BRICKS, "issuer",   MEMBERS,   "CONSTRAINED", "G1b"],
  ["Brick.holder",       S.BRICKS, "holder",   MEMBERS,   "CONSTRAINED", "G1b"],
  ["Brick.venture",      S.BRICKS, "venture",  VENTURES,  "DEFERRED", "round 23"],
  ["Brick.society",      S.BRICKS, "society",  SOCIETIES, "DEFERRED", "round 23"],
  ["Brick.block",        S.BRICKS, "block",    PROJECTS,  "DEFERRED", "round 23"],
  ["Block.owner",        S.BLOCKS, "owner",    MEMBERS,   "DEFERRED", "round 23"],
  ["Block.venture",      S.BLOCKS, "venture",  VENTURES,  "DEFERRED", "round 23"],
  ["Block.society",      S.BLOCKS, "society",  SOCIETIES, "DEFERRED", "round 23"],
  ["Venture.owner",      S.VENTURES, "owner",  MEMBERS,   "DEFERRED", "round 23"],
  ["Venture.society",    S.VENTURES, "society", SOCIETIES, "DEFERRED", "round 23"],
  ["Society.owner",      S.SOCIETIES, "owner", MEMBERS,   "DEFERRED", "round 23"],
  ["Message.author",     C.THREADS.flatMap((t) => t.messages), "author", MEMBERS, "DEFERRED", "round 23"],
  ["Message.brick",      C.THREADS.flatMap((t) => t.messages), "brick",  JOBS,    "DEFERRED", "round 23"],
  ["Thread.venture",     C.THREADS, "venture", VENTURES,  "DEFERRED", "round 23"],
  ["Thread.society",     C.THREADS, "society", SOCIETIES, "DEFERRED", "round 23"],
  ["Thread.block",       C.THREADS, "block",   PROJECTS,  "DEFERRED", "round 23"],
  ["Thread.brick",       C.THREADS, "brick",   JOBS,      "DEFERRED", "round 23"],
  ["Approval.brick",     S.APPROVALS ?? [], "brick", JOBS, "DEFERRED", "round 23"],
  ["Approval.handle",    S.APPROVALS ?? [], "handle", MEMBERS, "DEFERRED", "round 23"],
  ["SettlementRow.brick", S.SETTLEMENTS, "brick", JOBS,    "DEFERRED", "round 23"],
  ["SettlementRow.from", S.SETTLEMENTS, "from",  MEMBERS,  "DEFERRED", "round 23"],
  ["SettlementRow.to",   S.SETTLEMENTS, "to",    MEMBERS,  "DEFERRED", "round 23"],
  ["Call.requester",     C.CALLS, "requester",  MEMBERS,   "DEFERRED", "round 23"],
  ["Call.recipient",     C.CALLS, "recipient",  MEMBERS,   "DEFERRED", "round 23"],
  ["CallNote.author",    C.CALL_NOTES ?? [], "author", MEMBERS, "DEFERRED", "round 23"],
  ["CallNote.call",      C.CALL_NOTES ?? [], "call",   CALLS,   "DEFERRED", "round 23"],

  /* ── COMPUTED: no row to constrain, in any round ──────────────────────── */
  ["Thread.members[]",   C.THREADS, "members", MEMBERS,   "COMPUTED", "never"],
];

const rows = [];
for (const [kind, coll, field, target, cls, owner] of KINDS) {
  let seen = 0, broken = 0;
  const ok = has(target);
  for (const r of coll ?? []) {
    const v = r?.[field];
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) { for (const x of v) { seen++; if (!ok(x)) broken++; } }
    else {
      /* `Post.audience` carries the sentinel `everyone`, which is not a
         reference and must not be counted as a broken one. */
      if (field === "audience" && v === "everyone") continue;
      seen++; if (!ok(v)) broken++;
    }
  }
  rows.push({ kind, cls, owner, seen, broken });
}

/* ⛔ PROSE IS NOT A FIELD — it is a job code written into a sentence, so it is
   counted from the body text rather than from a column. */
const CODE = /\b[A-Z]{2}-\d{4}\b/;
const prosePosts = C.POSTS.filter((p) => CODE.test(p.body ?? ""));
const proseOnly = prosePosts.filter((p) => !p.brick);
rows.push({ kind: "Post.body names a job in prose", cls: "PROSE", owner: "never",
            seen: prosePosts.length, broken: proseOnly.length });

const total = rows.filter((r) => r.cls !== "PROSE").reduce((t, r) => t + r.seen, 0);
const brokenTotal = rows.reduce((t, r) => t + (r.cls === "PROSE" ? 0 : r.broken), 0);
const by = (c) => rows.filter((r) => r.cls === c).reduce((t, r) => t + r.seen, 0);

const tsv = ["kind\tclass\towner\treferences\tbroken",
  ...rows.map((r) => `${r.kind}\t${r.cls}\t${r.owner}\t${r.seen}\t${r.broken}`),
  `TOTAL (excluding PROSE)\t—\t—\t${total}\t${brokenTotal}`].join("\n");
writeFileSync("notes/references.tsv", tsv + "\n");

console.log(`\n  REFERENCES — ${rows.length} kinds walked, resolved against the record\n`);
for (const r of rows)
  console.log(`    ${r.broken ? "⛔" : r.seen === 0 ? "⚑ " : "✓ "} ${r.kind.padEnd(32)} ${r.cls.padEnd(12)} ${String(r.seen).padStart(5)}${r.seen === 0 ? "  UNUSED" : r.broken ? `  ${r.broken} BROKEN` : ""}`);
console.log(`\n    CONSTRAINED this round  ${String(by("CONSTRAINED")).padStart(5)}`);
console.log(`    DEFERRED to a later one ${String(by("DEFERRED")).padStart(5)}`);
console.log(`    COMPUTED, never a key   ${String(by("COMPUTED")).padStart(5)}`);
console.log(`    ─────────────────────────────`);
console.log(`    TOTAL                   ${String(total).padStart(5)} · broken: ${brokenTotal}`);
console.log(`    PROSE — a job code in a sentence: ${rows.at(-1).seen}, of which ${rows.at(-1).broken} carry no reference`);
/* ⛔ AND THE ONE KIND THIS GATE CANNOT COUNT, SAID OUT LOUD RATHER THAN LEFT
   READING "UNUSED". This instrument walks the RECORD; `post_refs` is written by
   members, so its population lives in the database and 0 here is the truth
   about the fixture rather than a finding about the product. */
console.log(`    ⚑ post_refs is 0 in the RECORD by construction — it holds what members named,`);
console.log(`      and the record contains no @ of any kind. \`npm run db:mentions\` counts it.\n`);

if (!process.argv.includes("--gate")) process.exit(0);

/* ─── THE GATE ───────────────────────────────────────────────────────────── */
/* ─── ROUND 23 · G1b · THE LIVE BRIEF IS DERIVED, NOT TYPED ─────────────────
   ⛔ **THIS READ `BRIEF-21.md` BY NAME.** It was right for exactly one round —
   and the moment a row owner lived in `BRIEF-23.md` the gate reported **2,847
   references "routed to a round with no brief"**, which was a true sentence
   about a file it was looking in the wrong place for.
   ⚑ **The live row is the one the law file marks, and three hooks already
   derive it the same way.** *A brief name typed into an instrument is the stale
   fact this repo hunts everywhere else.* */
const LIVE = (() => {
  const law = readFileSync("CLAUDE.md", "utf8");
  const row = law.split("\n").find((l) => /^\s*\|/.test(l) && l.includes("LIVE \u2014 START HERE"));
  return row?.match(/BRIEF-\d+[A-Z]?\.md/)?.[0] ?? "BRIEF-21.md";
})();
const brief = readFileSync(LIVE, "utf8");
const findings = [];

/* ① every kind has a class and an owner, and no kind is in two classes */
const seenKinds = new Map();
for (const r of rows) {
  if (!r.cls || !r.owner) findings.push(`${r.kind}: no class or no owner`);
  if (seenKinds.has(r.kind)) findings.push(`${r.kind}: appears twice — in ${seenKinds.get(r.kind)} and ${r.cls}`);
  seenKinds.set(r.kind, r.cls);
}
/* ② nothing is broken */
for (const r of rows) if (r.cls !== "PROSE" && r.broken) findings.push(`${r.kind}: ${r.broken} reference(s) resolve to nothing`);
/* ③ ⛔ ROUTING IS NOT DELIVERY — the owning ROW must claim the work */
const rowText = (id) => {
  /* ⛔ A ROW OWNER MAY LIVE IN ANY BRIEF, AND BOTH HARD-CODED ANSWERS WERE
     WRONG IN TURN. *Reading `BRIEF-21.md` reported round 23's rows as missing;
     reading the LIVE brief reported round 21's the same way.* **A row id is
     unique across the tree, so the tree is what gets searched.**
     ⚑ The next row is any row — `D1…D8` then `G1…G7`; a terminator that knows
     one letter reads one row as a whole brief. */
  const re = new RegExp(`^- \\[[ x]\\] \\*\\*${id} ·[\\s\\S]*?(?=\\n- \\[[ x]\\] \\*\\*[A-Z]|\\n## )`, "m");
  /* ⛔ NEWEST FIRST, BECAUSE A ROW ID IS ONLY UNIQUE IN ITS OWN ERA. Eleven
     briefs on this tree carry a `D3`; the one a live map routes to is the most
     recent. *Reading them in directory order resolved `D3` to a round from
     March and reported that it claims no key — a true sentence about the wrong
     row.* */
  const briefs = readdirSync(".").filter((f) => /^BRIEF-\d+[A-Z]?\.md$/.test(f))
    .sort((a, z) => (parseInt(z.match(/\d+/)[0], 10) - parseInt(a.match(/\d+/)[0], 10)));
  for (const f of briefs) {
    const m = readFileSync(f, "utf8").match(re);
    if (m) return m[0];
  }
  return null;
};
/* ⛔ THE PREDICATE WAS `/^D\d$/` AND IT DROPPED 26 OF 36 KINDS BEFORE THE CHECK
   RAN — every owner naming a ROUND rather than a ROW. **That is 19,385 of the
   20,983 references, 92% of this gate's own subject, and it printed "every
   owning row claims its keys" about a population it never looked at.**

   ⚑ **`S21c` FOUND IT AND IT IS THE `§FOUR-V` FAULT THIS GATE EXISTS TO CATCH
   — a reader reporting an absence as a pass** — committed inside the guard
   written to catch it. *An empty filter result is a hypothesis; mine was
   reported as a verdict.*

   ⛔ **SO THE PREDICATE IS ANY OWNER, AND A ROUND RESOLVES RATHER THAN SKIPS.**
   A row owner is searched in this brief. A ROUND owner is searched in that
   round's brief if one exists — and when it does not, **the claim must live
   where rounds are recorded and outlive this file**: `THE-ORDER.md`. *A key
   routed to a brief nobody has written is a key nobody will build, and the
   only thing standing between 19,385 references and silence is whether the
   destination is written down somewhere the next round reads.* */
const order = (() => { try { return readFileSync("THE-ORDER.md", "utf8"); } catch { return ""; } })();
const briefFor = (round) => {
  const n = String(round).match(/\d+/)?.[0];
  if (!n) return null;
  for (const f of readdirSync(".")) if (new RegExp(`^BRIEF-${n}[A-Z]?\\.md$`).test(f)) return readFileSync(f, "utf8");
  return null;
};
const CLAIM = /foreign key|constraint|REFERENCES|references \w+\(id\)/i;

for (const owner of [...new Set(rows.map((r) => r.owner))]) {
  if (owner === "never" || owner === "—") continue;   /* COMPUTED and PROSE own nothing */
  const mine = rows.filter((r) => r.owner === owner);
  const refs = mine.reduce((t, r) => t + r.seen, 0);

  /* a ROW owner is a letter, a number and an optional suffix — `D3`, `G1b` */
  if (/^[A-Z]\d+[a-z]?$/.test(owner)) {
    const t = rowText(owner);
    if (!t) { findings.push(`${owner}: ${mine.length} kind(s) routed to a row that is not in this brief`); continue; }
    if (!CLAIM.test(t)) findings.push(`${owner}: ${mine.length} kind(s) routed to it and its text claims no key — routing is not delivery`);
    continue;
  }

  /* ── an owner naming a ROUND ─────────────────────────────────────────── */
  const b = briefFor(owner);
  if (b) {
    if (!CLAIM.test(b)) findings.push(`${owner}: ${mine.length} kind(s) · ${refs} references routed to a brief that claims no key`);
    continue;
  }
  /* no brief yet — then the destination must be written where rounds are kept */
  const named = order.includes(owner) || order.toLowerCase().includes(owner.toLowerCase());
  if (!named)
    findings.push(`${owner}: ${mine.length} kind(s) · ${refs} references routed to a round with no brief AND no entry in THE-ORDER.md — nothing will build them`);
}
console.log(findings.length ? `  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`
                            : "  Every kind carries a class and an owner, nothing is broken, and every owning row claims its keys.\n");
process.exit(findings.length ? 1 : 0);
