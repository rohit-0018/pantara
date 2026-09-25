/* ─── ROUND 21 · D1 · SEED THE IDENTITY ROWS ────────────────────────────────

   ⛔ **IDENTITY AND NOTHING ELSE.** Every member, job, project, venture, society
   and room in the generated record gets one permanent id and the label it is
   known by today. **No attribute moves.**

   ⚑ **UUIDv7 IS MINTED HERE, IN JAVASCRIPT, AND THAT IS AN ENGINEERING CALL
   RATHER THAN A PREFERENCE.** `arch/BACKEND.md` rules UUIDv7 — 128-bit,
   time-ordered — and Postgres only grows `uuidv7()` natively at 18.
   `gen_random_uuid()` is v4 and is not time-ordered. **So minting it in the
   seeder is the only answer that is the same on PGlite today and on Neon
   later**, which is the whole point of the column being a `uuid` rather than
   a `text`.

   ⛔ **AND IT IS SAFE TO RUN TWICE, WHICH THE ROW REQUIRES.** The upsert is on
   the LABEL, so a second run finds every row already there and mints nothing —
   *an id that changed between runs would silently re-point every foreign key
   written against it.*                                                       */
import "./_ts.mjs";
import { randomUUID } from "node:crypto";

const { MEMBERS, BRICKS, BLOCKS, VENTURES, SOCIETIES, MEMBERSHIPS } = await import("../src/lib/seed.ts");
const { THREADS } = await import("../src/lib/content.ts");
const { sql, pg } = await import("../src/lib/db/pg.ts");

/** ⛔ UUIDv7: 48 bits of millisecond time, 4 bits of version, 74 of randomness.
 *  Built from a v4 rather than from scratch, so the randomness is the
 *  platform's and only the layout is ours. */
function uuidv7(ms) {
  const t = BigInt(ms).toString(16).padStart(12, "0");
  const r = randomUUID().replace(/-/g, "");
  /* time-high | time-low | version 7 | variant 10 | the rest random */
  const hex = t + "7" + r.slice(13, 16) + ((parseInt(r[16], 16) & 0x3 | 0x8).toString(16)) + r.slice(17);
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20,32)}`;
}

/* ⚑ THE TIME COMPONENT IS THE RECORD'S OWN, NOT THE WALL CLOCK. Round twenty
   cost an hour to exactly this: `taxonomy.ts`'s NOW is pinned and `Date.now()`
   disagrees with the product by the age of the pin. A time-ordered id whose
   order is the seeder's run time rather than the record's is a sort key that
   lies about the record it describes. */
const { NOW } = await import("../src/lib/taxonomy.ts");
let tick = 0;
const nextId = () => uuidv7(NOW + (tick++));

const TABLES = [
  ["members",   MEMBERS.map((m) => m.handle)],
  ["jobs",      BRICKS.map((b) => b.code)],
  ["projects",  BLOCKS.map((b) => b.id)],
  ["ventures",  VENTURES.map((v) => v.id)],
  ["societies", SOCIETIES.map((s) => s.id)],
  ["rooms",     THREADS.map((t) => t.id)],
];

/* ⛔ ROUND 28 · L2 · STOP THE DEV SERVER BEFORE RUNNING THIS, AND THERE ARE
   TWO REASONS — ONE FATAL AND ONE SILENT.
   1. **PGlite is single-writer per folder.** *`_base.mjs` records the same
      hazard from the other side: a gate minting a session behind the server's
      back HUNG.* **This one does not hang, it throws — which is the better
      failure and still not an obvious one from the stack it prints.**
   2. ⛔ **AND THE SILENT ONE IS WORSE: a running server's overlays have already
      cached.** *Driven — the societies were written correctly and
      `/society/assurance` went on saying "By application" for its column's
      DEFAULT, because `hydrateSocieties`'s applied promise was resolved for a
      version nothing had bumped.* **A seeder writing behind the server's back
      cannot call `refreshSocieties()`; restarting is what makes the write
      visible.** */
await pg();   /* boots and runs the migrations */

/* ⛔ THE HEADLINE SAID "identity rows only. No attribute moves." — TRUE IN
   ROUND 21 AND FALSE THE MOMENT `G1b` GAVE A JOB ITS ISSUER. *A stale sentence
   in the instrument is the fault this repo hunts everywhere else.* */
console.log("\n  SEED — identity for six kinds · and the attributes each round has moved since.\n");
for (const [table, labels] of TABLES) {
  const before = (await sql(`select count(*)::int as n from ${table}`))[0].n;
  for (const label of labels) {
    /* ⛔ ON CONFLICT DO NOTHING, keyed on the LABEL — a re-run must not mint a
       new id for a thing that already has one. */
    await sql(`insert into ${table} (id, label) values ($1, $2)
               on conflict (label) do nothing`, [nextId(), String(label)]);
  }
  const after = (await sql(`select count(*)::int as n from ${table}`))[0].n;
  console.log(`    ${table.padEnd(10)} ${String(after).padStart(5)} rows  ${after - before ? `(+${after - before})` : "(unchanged)"}`);
}
/* ─── ROUND 21 · D3 · THE POSTS AND THEIR LIKES ─────────────────────────────
   ⛔ EVERY REFERENCE IS RESOLVED TO AN ID BEFORE IT IS WRITTEN. The array holds
   handles and codes; the table holds uuids. That resolution is the migration. */
const idOf = async (table) => {
  const rows = await sql(`select id, label from ${table}`);
  return new Map(rows.map((r) => [r.label, r.id]));
};
const [mem, job, prj, ven, soc] = await Promise.all(
  ["members", "jobs", "projects", "ventures", "societies"].map(idOf));

/* ─── ⛔ ROUND 29 · N2 · THE TIER, WHICH `0025_tier.sql` GAVE A COLUMN ───────
   > # ⛔ **TWO ACTS FILTERED ON `m.tier` AGAINST A COLUMN THAT HAD NEVER EXISTED — POSTGRES `42703`, HTTP 500.**
   > *And `isHouse()` read the in-memory fixture, so the invitations PAGE and
   > the invitations ACTS asked two different questions with one word: a member
   > could be shown the page and be unable to use it.*
   ⚑ **THE FIXTURE IS THE SEED AND THE TABLE IS THE TRUTH ON TOP OF IT**, which
   is `lib/db/members.ts`'s ruling — so the record's own three values are
   written here and the resolver reads them back.
   ⛔ **IT WRITES ONLY THE 65 THE RECORD DESCRIBES.** *A member who walked in
   through the door keeps the column's default, `standard`, which is what the
   resolver has asserted in code since round 22.* */
{
  let moved = 0;
  for (const m of MEMBERS) {
    const id = mem.get(m.handle);
    if (!id) continue;
    await sql(`update members set tier = $1 where id = $2`, [m.tier ?? "standard", id]);
    moved++;
  }
  const back = await sql(`select tier, count(*)::int as n from members group by tier order by n desc`);
  /* ⛔ AND IT SAYS WHAT IT WROTE, not how many times it tried. *`L2` paid for
     this line: a COUNT cannot tell "65 updated" from "65 rows matched and every
     value is still the default".* */
  console.log(`    tiers      ${String(moved).padStart(5)} of the record written  ·  ${back.map((r) => `${r.tier}=${r.n}`).join("  ")}`);
}

/* ─── ROUND 28 · L2 · THE SOCIETIES' WHOLE SHAPE, AND THE ANSWER TO L2'S TRAP ─

   > # ⛔ **THE TRAP, IN THE ROW'S OWN WORDS: "once the shape is STORED, editing a fixture constant no longer changes a stored row."**
   > *Migrations run once, in order (`db/pg.ts:103`), and this build has already
   > paid for that lesson — a column appended to a migration that had already
   > run, and every read of the jobs table threw for most of round 23.*

   ⛔ **THE ANSWER IS THAT THE MIGRATION ADDS THE COLUMNS AND **THIS SEEDER**
   FILLS THEM, BECAUSE THE SEEDER IS RE-RUNNABLE AND A MIGRATION IS NOT.**
   *`npm run db:seed` after a fixture change rewrites every one of the nine.*
   ⚑ **AND IT IS AN `update`, NOT AN `insert … on conflict`** — the identity row
   is already there from the loop above, and this is the attribute pass the
   file's own headline has described since round 21: *"identity for six kinds ·
   and the attributes each round has moved since."*

   ⛔ **WHAT IT DOES NOT TOUCH: A SOCIETY A MEMBER MADE.** *`where s.owner_id is
   null or s.label = any(the fixture's nine)` — a room created through the
   product has no fixture to be rewritten from, and a seeder that overwrote it
   would be the fixture eating the record.* **`L4`'s later re-derivation of the
   bars reaches the nine the same way: change the fixture, re-run this.**    */
{
  const soc0 = await idOf("societies");
  const list = (xs) => (xs && xs.length ? xs.join(",") : null);
  for (const s of SOCIETIES) {
    const id = soc0.get(s.id);
    if (!id) continue;
    await sql(
      `update societies set blurb = $1, owner_id = $2, created_at = $3, route = $4,
              min_delivered = $5, min_standing = $6, bar_capital = $7, bar_domains = $8,
              bar_kind = $9, hide_members = $10, content_wall = $11, in_directory = $12,
              cap = $13, house = $14
        where id = $15`,
      [s.blurb, mem.get(s.owner) ?? null, s.createdAt, s.route,
       s.bar?.minDelivered ?? null, s.bar?.minStanding ?? null,
       list(s.bar?.capital), list(s.bar?.domains),
       s.bar?.entityKind && s.bar.entityKind.length === 1 ? s.bar.entityKind[0] : null,
       s.hideMembers, s.contentWall, s.inDirectory,
       /* ⛔ A CAP OF NONE IS `null`. *His ruling — "there can be unlimited
          members in each society" — and the fixture spells it as a number, so
          anything at or above the whole membership is read as none.* */
       s.cap >= MEMBERS.length ? null : s.cap,
       s.house, id]);
  }
  /* ⛔ AND THE ROSTER, FROM `MEMBERSHIPS`. *The join act writes these rows now;
     these are the record's own answer at seed time.* */
  let rows = 0;
  for (const m of MEMBERSHIPS) {
    const sid = soc0.get(m.society), mid = mem.get(m.handle);
    if (!sid || !mid) continue;
    await sql(`insert into society_members (society_id, member_id, role, since)
               values ($1, $2, $3, $4) on conflict (society_id, member_id) do nothing`,
      [sid, mid, m.role === "admin" ? "admin" : "member", m.since ?? NOW]);
    rows++;
  }
  /* ⛔ AND IT SAYS WHAT IT WROTE, not how many times it tried. *A seeder that
     reports a COUNT cannot tell "nine updated" from "nine rows matched and every
     value is still the default", which is exactly the fault this line was added
     to find.* */
  const back = await sql(`select label, route, house, cap from societies order by label`);
  const shaped = back.filter((r) => r.route === (SOCIETIES.find((x) => x.id === r.label)?.route ?? r.route)).length;
  console.log(`    societies  ${String(shaped).padStart(5)} shaped  ·  ${rows} roster rows  ·  ${back.filter((r) => r.house).length} Pantara's own`);
  for (const r of back) console.log(`               ${String(r.label).padEnd(16)} ${String(r.route).padEnd(12)} house=${r.house} cap=${r.cap ?? "none"}`);
}

/* ─── ROUND 23 · G4 · THE ROOMS, WHO IS IN THEM, AND WHAT WAS SAID ──────────
   ⛔ **THE MEMBERSHIP IS THE GUARD.** `writeToRoom`'s `where exists (…)` is what
   stops a member writing into a room they are not in — so it has to be rows,
   not a derivation at read time.
   ⚑ **A VENTURE ROOM'S MEMBERSHIP IS DERIVED FROM WHO HOLDS ITS BRICKS** and
   `D2` classed those COMPUTED. *They are written here anyway, as the record has
   them today: the derivation is the AUTHORITY and these are its answer at seed
   time — a room whose membership later changes gets its rows rewritten by the
   round that owns the derivation.* **Said here rather than discovered.** */
{
  const { THREADS: TH } = await import("../src/lib/content.ts");
  const room = await idOf("rooms");
  for (const t of TH) {
    await sql(`update rooms set kind = $1, title = $2, venture = $3, society = $4 where label = $5`,
      [t.kind, t.title, t.venture ? ven.get(t.venture) ?? null : null,
       t.society ? soc.get(t.society) ?? null : null, t.id]);
    for (const h of t.members) {
      const m = mem.get(h);
      if (!m) continue;
      await sql(`insert into room_members (room_id, member_id) values ($1,$2)
                 on conflict (room_id, member_id) do nothing`, [room.get(t.id), m]);
    }
  }
  const rm = (await sql(`select count(*)::int as n from room_members`))[0].n;
  console.log(`    room_membe ${String(rm).padStart(5)} rows`);

  const beforeM = (await sql(`select count(*)::int as n from messages`))[0].n;
  for (const t of TH) {
    for (const m of t.messages) {
      await sql(`insert into messages (id, label, room_id, author, body, at, brick, block)
                 values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (label) do nothing`,
        [nextId(), m.id, room.get(t.id), mem.get(m.author), m.body, m.at,
         m.brick ? job.get(m.brick) ?? null : null, m.block ? prj.get(m.block) ?? null : null]);
    }
  }
  const afterM = (await sql(`select count(*)::int as n from messages`))[0].n;
  console.log(`    messages   ${String(afterM).padStart(5)} rows        ${afterM - beforeM ? `(+${afterM - beforeM})` : "(unchanged)"}`);
}

/* ─── ROUND 23 · G1b · THE JOB'S OWN ATTRIBUTES, AND ITS TICKS ──────────────
   ⛔ **`D1` MOVED IDENTITY AND NOTHING ELSE; `D2` ROUTED 2,847 ISSUER AND
   HOLDER REFERENCES HERE.** *Both were right, and `S21d` named the debt so this
   round would inherit a named thing rather than a surprise.*
   ⚑ **AN UPDATE, NOT AN INSERT: the row already exists and only ever gains
   columns** — which is what makes this safe to run twice. */
{
  const beforeJ = (await sql(`select count(*)::int as n from jobs where issuer is not null`))[0].n;
  for (const b of BRICKS) {
    /* ⛔ ROUND 36 · N4 · AND THE GRAPH. *`dependsOn` is 164 fixture jobs'
       worth of ordering that lived only in the generated record — so the act
       could not see it and `takeJob` let a member take work that is waiting on
       somebody else's.* **An empty array, not a null, where a job waits on
       nothing: the column then says "asked and answered" rather than "never
       asked".** */
    await sql(`update jobs set issuer = $1, holder = $2, state = $3, depends_on = $5 where label = $4`,
      [mem.get(b.issuer) ?? null, b.holder ? mem.get(b.holder) ?? null : null, b.state, b.code, b.dependsOn ?? []]);
  }
  const afterJ = (await sql(`select count(*)::int as n from jobs where issuer is not null`))[0].n;
  console.log(`    jobs       ${String(afterJ).padStart(5)} with an issuer  ${afterJ - beforeJ ? `(+${afterJ - beforeJ})` : "(unchanged)"}`);

  /* ⛔ THE TICKS. `approvals: { issuer?: number; holder?: number }` is two
     optional timestamps on a shape that cannot say who ticked; the table says
     it, once per side, and the unique index is the product's own rule. */
  const jobId = await idOf("jobs");
  const beforeT = (await sql(`select count(*)::int as n from ticks`))[0].n;
  for (const b of BRICKS) {
    const pairs = [
      ["issuer", b.approvals?.issuer, b.issuer],
      ["holder", b.approvals?.holder, b.holder],
    ];
    for (const [side, at, handle] of pairs) {
      if (!at || !handle) continue;
      await sql(`insert into ticks (job_id, by, member_id, at) values ($1,$2,$3,$4)
                 on conflict (job_id, by) do nothing`,
        [jobId.get(b.code), side, mem.get(handle), at]);
    }
  }
  const afterT = (await sql(`select count(*)::int as n from ticks`))[0].n;
  console.log(`    ticks      ${String(afterT).padStart(5)} rows        ${afterT - beforeT ? `(+${afterT - beforeT})` : "(unchanged)"}`);
}

const { POSTS } = await import("../src/lib/content.ts");
const beforeP = (await sql(`select count(*)::int as n from posts`))[0].n;

/* ⚑ TWO PASSES, BECAUSE A REPLY POINTS AT A POST. `parent` is a self-key, so
   every row must exist before any parent is set — the alternative is ordering
   149 rows by a graph, which is work the database will do for free. */
for (const p of POSTS) {
  await sql(`insert into posts (id, label, author, kind, body, deferred, brick, block,
              venture, person, society, price, deadline, at, house, chart, outside_event)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
             on conflict (label) do nothing`,
    [nextId(), p.id, mem.get(p.author), p.kind, p.body, p.deferred ?? null,
     p.brick ? job.get(p.brick) : null, p.block ? prj.get(p.block) : null,
     p.venture ? ven.get(p.venture) : null, p.person ? mem.get(p.person) : null,
     p.audience && p.audience !== "everyone" ? soc.get(p.audience) : null,
     p.price ?? null, p.deadline ?? null, p.at, p.house ?? false,
     p.chart ? JSON.stringify(p.chart) : null,
     p.outsideEvent ? JSON.stringify(p.outsideEvent) : null]);
}
const post = await idOf("posts");
for (const p of POSTS) {
  if (!p.parent) continue;
  await sql(`update posts set parent = $1 where label = $2`, [post.get(p.parent), p.id]);
}
const afterP = (await sql(`select count(*)::int as n from posts`))[0].n;
console.log(`    ${"posts".padEnd(10)} ${String(afterP).padStart(5)} rows  ${afterP - beforeP ? `(+${afterP - beforeP})` : "(unchanged)"}`);

/* the likes join — pairs of member and post */
const beforeL = (await sql(`select count(*)::int as n from post_likes`))[0].n;
if (!beforeL) {
  for (const p of POSTS)
    for (const h of p.likes ?? [])
      await sql(`insert into post_likes (post_id, member_id) values ($1, $2)`,
        [post.get(p.id), mem.get(h)]);
}
const afterL = (await sql(`select count(*)::int as n from post_likes`))[0].n;
console.log(`    ${"post_likes".padEnd(10)} ${String(afterL).padStart(5)} rows  ${afterL - beforeL ? `(+${afterL - beforeL})` : "(unchanged)"}`);

/* ─── ROUND 24 · H2 · THE TEMPLATE LIBRARY ─────────────────────────────────
   ⛔ **A TEMPLATE IS A ROW, NOT A FILE** — his ruling, third consequence. So
   `src/lib/cut/starters.ts` is an INPUT HERE and never a read path: with this
   table empty the cutter has no library and refuses by name, which is a state
   `npm run cutter` drives rather than a state nobody has seen.
   ⚑ **IT ONLY EVER ADDS.** *An operator's written-up trade and `H3`'s
   corrections are rows in this table; a seed run that overwrote them would
   delete the flywheel the ruling exists to buy.* A starter whose label is
   already there is left exactly as it is. */
{
  const { STARTERS } = await import("../src/lib/cut/starters.ts");
  const beforeT = (await sql(`select count(*)::int as n from templates`))[0].n;
  for (const t of STARTERS) {
    await sql(
      `insert into templates (id, label, title, domain, matches, rows, source, confidence, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       on conflict (label) do nothing`,
      [nextId(), t.label, t.title, t.domain, t.matches.join(" "),
       JSON.stringify(t.rows), t.source, t.confidence, NOW]);
  }
  const afterT = (await sql(`select count(*)::int as n from templates`))[0].n;
  console.log(`    ${"templates".padEnd(10)} ${String(afterT).padStart(5)} rows  ${afterT - beforeT ? `(+${afterT - beforeT})` : "(unchanged)"}`);

  /* ⛔ AND NO PROVIDER ROW IS WRITTEN. *With none enabled the cutter is
     template-only and says so — that is the DEFAULT, and it is why this round
     ships working before any key exists.* **No key is ever committed.** */
  const prov = (await sql(`select count(*)::int as n from providers where enabled = true`))[0].n;
  console.log(`    ${"providers".padEnd(10)} ${String(prov).padStart(5)} enabled  (template-only, and the surface says so)`);
}

console.log("");
process.exit(0);
