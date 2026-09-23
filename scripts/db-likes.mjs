/* ─── ROUND 21 · D7 · THE 1,086 PAIRS, THE INDEX, AND D2'S SECOND FAIL-DRIVE ─

   ⛔ **`D2` ROUTED TWO FAIL-DRIVES OUT OF ITSELF BECAUSE ITS TABLES DID NOT
   EXIST YET.** *The first — a post naming a job that does not exist — landed in
   `D3`. **The second is this one: delete an identity row that a like points at,
   and assert THE CONSTRAINT names it, not the application.***

   ⚑ **AND THE REFERENTIAL ACTION IS THE PRODUCT'S OWN RULING, NOT A DEFAULT.**
   The record says on screen that a member's rows are never deleted, so a CASCADE
   would contradict the product: deleting a member would silently delete the
   evidence they were ever here. **RESTRICT means the database refuses, loudly.**

   Run with the dev server DOWN:  node scripts/db-likes.mjs                  */
import "./_ts.mjs";
const { POSTS } = await import("../src/lib/content.ts");
const { sql, tx } = await import("../src/lib/db/pg.ts");

/* ⛔ A PROBE IS NOT A CHANGE. Both fail-drives below ask the database to accept
   something it must refuse — and if it ever DOES accept one, the gate must not
   be the thing that deleted a member or double-counted a like. Each runs inside
   a transaction that always rolls back: the refusal is caught on the way out,
   and an acceptance is undone before anybody reads it. */
const ROLLBACK = "__probe_rollback__";
async function probe(fn) {
  try {
    await tx(async (q) => { await fn(q); throw new Error(ROLLBACK); });
  } catch (e) {
    const m = String(e?.message ?? e);
    return m.includes(ROLLBACK) ? { accepted: true, said: "" } : { accepted: false, said: m };
  }
  return { accepted: true, said: "" };
}

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* ─── ① THE SEEDED PAIRS ARE THERE, AND NONE OF THEM IS THERE TWICE ─────── */
const seeded = POSTS.reduce((t, p) => t + p.likes.length, 0);
const [{ n: rows }] = await sql(`select count(*)::int as n from post_likes`);
const [{ n: distinct }] = await sql(`select count(*)::int as n from (select distinct post_id, member_id from post_likes) x`);
if (rows < seeded) findings.push(`the table holds ${rows} pairs and the seed holds ${seeded} — rows are missing`);
if (rows !== distinct) findings.push(`${rows - distinct} duplicate (member, post) pair(s) — one member is counting more than once`);

/* ─── ② A DUPLICATE IS REFUSED BY THE INDEX ─────────────────────────────── */
const one = (await sql(`select post_id::text as post, member_id::text as member from post_likes limit 1`))[0];
if (!one) { console.log("\n  ⛔ COULD NOT MEASURE — no likes in the table.\n"); process.exit(2); }
let refusedDup = false;
if (SELFTEST) {
  /* ⛔ THE INJURY: take the index away and put a second row in. It is the only
     way to produce the state the first clause asserts cannot exist — and it is
     restored below whatever happens. */
  await sql(`drop index post_likes_pair`);
  await sql(`insert into post_likes (post_id, member_id) values ($1,$2)`, [one.post, one.member]);
} else {
  const dup = await probe((q) =>
    q(`insert into post_likes (post_id, member_id) values ($1,$2)`, [one.post, one.member]));
  refusedDup = !dup.accepted;
  if (dup.accepted)
    findings.push("a second like from the same member on the same post was ACCEPTED — `post_likes_pair` is not there");
}

/* ─── ③ AND D2'S SECOND FAIL-DRIVE: THE CONSTRAINT NAMES IT ─────────────── */
/* ⛔ THE SUBJECT HAS TO BE ISOLATED, AND THE FIRST VERSION OF THIS DRIVE WAS
   NOT. It deleted any member who had a like — and that member had also WRITTEN
   posts, so the constraint that fired was `posts_author_fkey`. **The database
   refused, correctly, and named a different table**, and the assertion read as
   a failure of the thing it was testing. *A fail-drive that asserts WHICH
   constraint fires must pick a row whose only blocker is that constraint;
   otherwise it is testing the planner's order.* */
const isolated = (await sql(`
  select m.id::text as id, m.label
    from members m
   where exists     (select 1 from post_likes l where l.member_id = m.id)
     and not exists (select 1 from posts p     where p.author    = m.id)
     and not exists (select 1 from posts p     where p.person    = m.id)
     and not exists (select 1 from post_refs r where r.member_id = m.id)
     and not exists (select 1 from sessions s  where s.member_id = m.id)
   limit 1`))[0];
const subject = isolated ?? { id: one.member, label: "(not isolated)" };
const gone = await probe((q) => q(`delete from members where id = $1`, [subject.id]));
const refusedDelete = !gone.accepted;
const named = gone.said;
if (!refusedDelete) findings.push("⛔ a member with likes against their name was DELETED — the key is not restricting anything");
else if (isolated && !/post_likes/.test(named)) findings.push(`the refusal does not name post_likes: ${named.slice(0, 90)}`);
else if (!isolated) findings.push("could not isolate a member whose only blocker is a like — the drive proved a refusal, not WHICH refusal");

if (SELFTEST) {
  const [{ n: now }] = await sql(`select count(*)::int as n from (select distinct post_id, member_id from post_likes) x`);
  const [{ n: all }] = await sql(`select count(*)::int as n from post_likes`);
  const caught = all !== now;
  /* restore, in the order the injury cannot block: the row first, then the index */
  await sql(`delete from post_likes where ctid = (select ctid from post_likes where post_id = $1 and member_id = $2 limit 1)`,
    [one.post, one.member]).catch(async (e) => { console.log(`  ⛔ COULD NOT REMOVE THE DUPLICATE: ${e.message}`); });
  await sql(`create unique index if not exists post_likes_pair on post_likes (post_id, member_id)`)
    .catch((e) => console.log(`  ⛔ COULD NOT PUT THE INDEX BACK: ${e.message}`));
  console.log(`\n  SELFTEST — the index was dropped and a duplicate pair inserted.`);
  console.log(`  ${caught ? "✓  the duplicate clause named it: " + all + " rows against " + now + " distinct." : "⛔  IT PASSED ANYWAY."}\n`);
  process.exit(caught ? 0 : 1);
}

console.log(`\n  POST_LIKES — ${rows} pair(s) · ${seeded} from the seed · ${rows - seeded} pressed through the product`);
console.log(`               ${distinct} distinct (member, post) — one member counts once`);
console.log(`               a second like from the same member is refused by \`post_likes_pair\``);
console.log(`               ⛔ deleting @${subject.label}, whose only blocker is a like, is refused by the DATABASE`);
console.log(`                  and the refusal names post_likes\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  The count beside a post is a count of rows, and the rows cannot be deleted out from under it.\n");
process.exit(0);
