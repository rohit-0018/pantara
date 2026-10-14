-- ─── ROUND 21 · D1 · EVERY THING IN THE RECORD GETS AN IDENTITY ROW ─────────
--
-- ⛔ IDENTITY AND NOTHING ELSE. One thin table per entity kind: an id, and the
--    label it is known by today. Not one attribute moves, not one surface
--    changes, and not one of the 86 files that import the record is touched.
--
--    Revision 1 of this round put only posts in the database and then ordered
--    foreign keys on everything — and a foreign key needs a table to point at.
--    Of the 4,629 references walked, 33 had both ends inside what that round
--    created. This is the third answer between shrinking the guarantee to
--    nothing and migrating the whole record on day one: move the IDENTITY of
--    everything and the ATTRIBUTES of nothing.
--
-- ⛔ BOTH KEYS COEXIST, DELIBERATELY. `arch/BACKEND.md` rules UUIDv7 and demotes
--    the handle and the code to labels — but the 86 files that resolve a member
--    by handle keep working, untouched, because `label` is still here and still
--    unique. NEW columns written from this round on point at `id`; existing
--    lookups keep their labels until their own round moves them.
--
-- ⚑ AND `label` CARRIES THE UNIQUENESS CONSTRAINT rather than `id` alone,
--    because the label is what every existing file still looks things up by —
--    a duplicate label is the failure this round can actually cause.
--
-- ⚑ SAFE TO RUN TWICE: `create table if not exists`, and the seeder upserts on
--    the label. The runner wraps this file in one transaction.

create table if not exists members (
  id    uuid primary key,
  label text not null unique          -- the handle: `ines`
);

create table if not exists jobs (
  id    uuid primary key,
  label text not null unique          -- the brick code: `PR-0346`
);

create table if not exists projects (
  id    uuid primary key,
  label text not null unique          -- the block id: `BL-0104`
);

create table if not exists ventures (
  id    uuid primary key,
  label text not null unique
);

create table if not exists societies (
  id    uuid primary key,
  label text not null unique
);

create table if not exists rooms (
  id    uuid primary key,
  label text not null unique          -- the thread id: `th-blk-BL-0104`
);
