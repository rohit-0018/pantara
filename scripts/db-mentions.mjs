/* ─── ROUND 21 · D6 · THE TWO ASSERTIONS THE BROWSER CANNOT MAKE ────────────

   ⛔ **THE ROW'S CHECKER HAS FOUR CLAUSES AND TWO OF THEM ARE ABOUT STORAGE:**
   *assert the rows store ids, not strings* · *change a member's label and assert
   the post still resolves — which is the whole reason it is a reference.*
   **Neither can be seen through a page**, and PGlite is single-writer per
   folder, so neither can run while the dev server holds it. `D5` found that
   twice — once as a ten-minute hang and once as a corrupted data directory —
   and `npm run db:verify` is where the gates that open the database live.

   ⚑ **AND THE RENAME IS THE ONE THAT CANNOT BE FAKED.** A renderer that matched
   `@ines` with a regex would pass every other clause in this file. It fails
   this one, because after the rename there is no `@ines` in the record to match
   and the post still has to name that member.

   Run with the dev server DOWN:  node scripts/db-mentions.mjs               */
import "./_ts.mjs";
const { postsFromDb } = await import("../src/lib/db/posts.ts");
const { sql } = await import("../src/lib/db/pg.ts");

const SELFTEST = process.argv.includes("--selftest");
const findings = [];

/* ─── ① THE ROWS STORE IDS, NOT STRINGS ─────────────────────────────────── */
const raw = await sql(`select post_id::text as post, kind,
                              coalesce(member_id::text, job_id::text, project_id::text) as target,
                              as_typed
                         from post_refs`);
if (!raw.length) {
  console.log("\n  ⛔ COULD NOT MEASURE — no post names anything yet. Run `npm run mentions` first.\n");
  process.exit(2);
}
const labels = new Set([
  ...(await sql(`select label from members`)).map((r) => r.label),
  ...(await sql(`select label from jobs`)).map((r) => r.label),
  ...(await sql(`select label from projects`)).map((r) => r.label),
]);
const notUuid = raw.filter((r) => !/^[0-9a-f-]{36}$/.test(r.target ?? ""));
if (notUuid.length) findings.push(`${notUuid.length} reference(s) do not store a uuid — first is ${notUuid[0].target}`);
const stored = raw.filter((r) => labels.has(r.target));
if (stored.length) findings.push(`${stored.length} reference(s) store a LABEL where D1 rules an id — ${stored[0].target}`);

/* ─── ② A KEY THAT POINTS AT NOTHING IS REFUSED BY THE DATABASE ─────────── */
const anyPost = (await sql(`select id::text as id from posts limit 1`))[0];
let refusedGhost = false;
try {
  await sql(`insert into post_refs (post_id, kind, member_id, as_typed)
             values ($1,'member','00000000-0000-7000-8000-ffffffffffff','@ghost')`, [anyPost.id]);
} catch { refusedGhost = true; }
await sql(`delete from post_refs where as_typed = '@ghost'`).catch(() => {});
if (!refusedGhost) findings.push("a reference naming a member who does not exist was ACCEPTED — the key is not enforced");

/* ─── ③ AND SO IS A ROW THAT NAMES TWO THINGS, OR NONE ──────────────────── */
const someone = (await sql(`select id::text as id from members limit 1`))[0];
const someJob = (await sql(`select id::text as id from jobs limit 1`))[0];
let refusedBoth = false;
try {
  await sql(`insert into post_refs (post_id, kind, member_id, job_id, as_typed)
             values ($1,'member',$2,$3,'@two')`, [anyPost.id, someone.id, someJob.id]);
} catch { refusedBoth = true; }
await sql(`delete from post_refs where as_typed = '@two'`).catch(() => {});
if (!refusedBoth) findings.push("a reference naming BOTH a member and a job was accepted — `post_refs_one_target` is not doing anything");

/* ─── ④ THE RENAME — the clause that makes it a reference ───────────────── */
const before = await postsFromDb();
const carrying = before.find((p) => p.refs?.some((r) => r.kind === "member"));
if (!carrying) {
  console.log("\n  ⛔ COULD NOT MEASURE — no post names a member yet. Run `npm run mentions` first.\n");
  process.exit(2);
}
const was = carrying.refs.find((r) => r.kind === "member").label;
const now = `${was}-renamed`;
let renamedOk = false, drawnAs = "", injured = null;

/* ⛔ AND THE RESTORE IS WRITTEN BEFORE THE INJURY, BECAUSE THE FIRST VERSION OF
   THIS FILE COULD NOT UNDO ITSELF. It re-pointed EVERY member reference on the
   post at one member — and the post names two — so it collided with
   `post_refs_post_member`, the very index three clauses above assert is real.
   The insert threw, the restore threw on the same collision, and the record was
   left with a member called `marguerite-renamed`. **A selftest that injures a
   live database restores in an order its own injury cannot block**: the
   reference first, while the labels are still moved, then the label, each in
   its own catch. */
try {
  await sql(`update members set label = $1 where label = $2`, [now, was]);
  if (SELFTEST) {
    /* ONE row, named by the member it points at — never "every reference on
       this post", which is what made the injury unrepairable. */
    const mine = await sql(`select member_id::text as id from post_refs
                             where post_id = (select id from posts where label = $1)
                               and member_id is not null`, [carrying.id]);
    const taken = new Set(mine.map((r) => r.id));
    const pool = await sql(`select id::text as id from members limit 40`);
    const other = pool.find((r) => !taken.has(r.id));
    const from = [...taken][0];
    if (other && from) {
      await sql(`update post_refs set member_id = $1
                  where post_id = (select id from posts where label = $2) and member_id = $3`,
        [other.id, carrying.id, from]);
      injured = { from, to: other.id };
    }
  }
  const after = await postsFromDb();
  const again = after.find((p) => p.id === carrying.id);
  const ref = again?.refs?.find((r) => r.kind === "member");
  drawnAs = ref?.label ?? "—";
  renamedOk = !!ref && ref.label === now;
  if (!renamedOk)
    findings.push(`the post stopped naming that member when their label changed — it reads "${drawnAs}", not "${now}". It was matching text, not holding a reference.`);
} finally {
  if (injured) {
    try {
      await sql(`update post_refs set member_id = $1
                  where post_id = (select id from posts where label = $2) and member_id = $3`,
        [injured.from, carrying.id, injured.to]);
    } catch (e) { console.log(`  ⛔ COULD NOT PUT THE REFERENCE BACK: ${e.message}`); }
  }
  try {
    await sql(`update members set label = $1 where label = $2`, [was, now]);
  } catch (e) { console.log(`  ⛔ COULD NOT PUT THE LABEL BACK — the record now holds ${now}: ${e.message}`); }
}

if (SELFTEST) {
  console.log(`\n  SELFTEST — the reference on ${carrying.id} was re-pointed at another member.`);
  console.log(`  ${!renamedOk ? "✓  the rename clause named it: it read \"" + drawnAs + "\"." : "⛔  IT PASSED ANYWAY — the clause is reading nothing."}\n`);
  process.exit(!renamedOk ? 0 : 1);
}

console.log(`\n  POST_REFS — ${raw.length} reference(s): ${raw.filter((r) => r.kind === "member").length} member · ${raw.filter((r) => r.kind === "job").length} job · ${raw.filter((r) => r.kind === "project").length} project`);
console.log(`              every target is a uuid and none is any label`);
console.log(`              a reference naming nobody is refused by the DATABASE, and so is one naming two things`);
console.log(`              ⛔ ${was} renamed → the post drew "${drawnAs}" and still named the same member\n`);
if (findings.length) {
  console.log(`  ⛔ ${findings.length} finding(s)\n${findings.map((f) => "    " + f).join("\n")}\n`);
  process.exit(1);
}
console.log("  A name in a post is a row pointing at a thing, and the thing can be renamed.\n");
process.exit(0);
