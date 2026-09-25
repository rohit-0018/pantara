-- ─── ROUND 36 · N3 · A PROJECT IS A THING IN THE RECORD ───────────────────
--
-- ⛔ **`projects` WAS `id` AND `label`, AND NOTHING HAD EVER WRITTEN A ROW INTO
-- IT.** *Driven: `grep -rn "into projects" src/ scripts/` returns zero.*
-- ⚑ **AND IT IS NOT UNREAD — `sayOnWire.ts` looks a label up in it and
-- `db/posts.ts` and `db/rooms.ts` join it.** *So it is a live table with no
-- writer, not an empty one to redefine: every column here is added, and the two
-- that existed are untouched.*
--
-- ⛔ **THE SHAPE IS STORED, NOT INFERRED, AND THAT IS THE ROW.** *`making.ts`
-- calls the choice between `one`, `sequence` and `parallel` "the decision a
-- person is actually making here" — it lived in a React variable and died at
-- the act.* **It is not cosmetic: the three are three different graphs and the
-- Studio prices them apart — the same five jobs are 31 weeks in sequence and 25
-- in parallel.**
alter table projects add column if not exists owner      uuid references members(id);
alter table projects add column if not exists objective  text;
-- 'one' · 'sequence' · 'parallel' — what the member chose, kept
alter table projects add column if not exists shape      text;
alter table projects add column if not exists created_at bigint;

-- ⛔ **AND THE COLUMN THAT TIES A JOB TO ITS PROJECT, WHICH TWO ROUNDS HAVE NOW
-- ASKED FOR.** *`scripts/room.mjs` recorded in round 25 that `jobs` has no
-- `block` column and that a project room's membership "cannot be derived
-- against this schema"; round 33 re-drove it and found it still absent.*
-- ⚑ **`Brick` has declared `block` in the domain model since round ten** — only
-- the table and the write were missing.
alter table jobs add column if not exists block uuid references projects(id);
create index if not exists jobs_block on jobs (block);
