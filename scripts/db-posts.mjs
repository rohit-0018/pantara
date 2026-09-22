/* ─── ROUND 21 · D3 · THE FEED COMPARED, AND THE ASSERTION THAT CANNOT BE FOOLED

   ⛔ **`S21a`'s SHARPEST HALF: THE OLD EXIT CONDITION PASSED ON THE WRONG
   ANSWER.** *A field-for-field comparison against the generated array succeeds
   trivially if the columns store handles, because the array's `author` IS a
   handle — and `REFERENCES members(label)` is legal Postgres, so "it has a
   foreign key" does not disambiguate it either.*

   **SO THERE ARE TWO ASSERTIONS AND ONE OF THEM CANNOT BE SATISFIED BY THE
   FAULT:**
     ① the feed from the table equals the feed from the array, field for field,
        after ids are resolved back to labels;
     ② **the stored column is NOT the label** — read raw, `posts.author` must be
        a uuid that is not any member's handle.                               */
import "./_ts.mjs";
const { POSTS } = await import("../src/lib/content.ts");
const { postsFromDb } = await import("../src/lib/db/posts.ts");
const { sql } = await import("../src/lib/db/pg.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

if (SELFTEST) {
  /* the injury is the fault itself: put a handle where an id belongs.
     `author` is a uuid column, so the shape of the lie has to be a real
     member's row re-pointed — which is what a handle-keyed schema would do. */
  const [a, b] = await sql(`select id, label from members order by label limit 2`);
  await sql(`update posts set author = $1 where author = $2`, [b.id, a.id]);
  console.log(`\n  SELFTEST — every post by ${a.label} re-pointed at ${b.label}.`);
}

/* ─── ① FIELD FOR FIELD ──────────────────────────────────────────────────── */
const fromDb = await postsFromDb();
const byId = new Map(fromDb.map((p) => [p.id, p]));
const norm = (v) => (Array.isArray(v) ? [...v].sort().join("|") : v === undefined ? "∅" : JSON.stringify(v));

/* ⛔ ROUND 21 · D5 · THE ARRAY IS THE SEED, NOT THE CEILING. This asserted
   the counts were EQUAL, and it was right until `D5` — the round that lets a
   member write a row the generated array will never have. **A gate that
   requires the table to stay the size of the seed forbids the product from
   working.**
   ⚑ So the assertion is CONTAINMENT: every post in the array is in the table,
   field for field. What the product wrote beyond it is reported, never failed
   on — and a table SMALLER than the seed is still a finding. */
const written = fromDb.length - POSTS.length;
if (fromDb.length < POSTS.length)
  findings.push(`the table returns ${fromDb.length} posts and the seed holds ${POSTS.length} — rows are missing`);

const FIELDS = ["author", "kind", "body", "deferred", "brick", "block", "venture", "person",
                "parent", "audience", "price", "deadline", "at", "house", "likes"];
let compared = 0;
for (const want of POSTS) {
  const got = byId.get(want.id);
  if (!got) { findings.push(`${want.id}: in the array, not in the table`); continue; }
  for (const f of FIELDS) {
    compared++;
    if (norm(want[f]) !== norm(got[f]))
      findings.push(`${want.id}.${f}: array ${norm(want[f])} · table ${norm(got[f])}`);
  }
}

/* ─── ② AND THE STORED VALUE IS NOT THE LABEL ────────────────────────────── */
const handles = new Set((await sql(`select label from members`)).map((r) => r.label));
const raw = await sql(`select author::text as author from posts limit 200`);
const stored = raw.filter((r) => handles.has(r.author));
if (stored.length)
  findings.push(`${stored.length} post(s) store a HANDLE in author where D1 rules an id — ${stored[0].author}`);
const notUuid = raw.filter((r) => !/^[0-9a-f-]{36}$/.test(r.author));
if (notUuid.length) findings.push(`${notUuid.length} post author(s) are not a uuid`);

/* ─── ③ AND THE KEYS ARE REAL — the fail-drive D2 routed here ────────────── */
let refused = false;
try {
  await sql(`insert into posts (id, label, author, kind, body, at, brick)
             values ($1,$2,(select id from members limit 1),'say','x',0,
                     '00000000-0000-7000-8000-ffffffffffff')`,
    ["00000000-0000-7000-8000-fffffffffffe", "__selftest_bad_fk"]);
} catch { refused = true; }
await sql(`delete from posts where label = $1`, ["__selftest_bad_fk"]).catch(() => {});
if (!refused) findings.push("a post naming a job that does not exist was ACCEPTED — the database is not enforcing the key");

if (SELFTEST) {
  const caught = findings.some((f) => f.includes(".author:"));
  console.log(`\n  ${findings.length} finding(s); first three:`);
  for (const f of findings.slice(0, 3)) console.log(`    ⛔ ${f}`);
  console.log(`\n  ${caught ? "✓  the field-for-field comparison named the changed rows." : "⛔  THE COMPARISON DID NOT NOTICE."}`);
  console.log(`  ⚑ re-run \`node scripts/db-seed.mjs\` after resetting — the injury is a real UPDATE.\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  POSTS — ${fromDb.length} in the table · ${POSTS.length} from the seed · ${written} written by the product`);
console.log(`          ${compared} field comparisons · ids resolved back to labels`);
console.log(`          the stored author is a uuid and is not any member's handle`);
console.log(`          a post naming a job that does not exist is refused by the DATABASE\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.slice(0, 8).map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The feed from the table and the feed from the array are the same feed.\n");
process.exit(0);
