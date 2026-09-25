-- ─── ROUND 36 · N4 · A DEPENDENCY BINDS THE ACT, NOT JUST THE PAGE ─────────
--
-- ⛔ THE RULE IS DRAWN IN ELEVEN FILES AND WAS ENFORCED IN ZERO ACTS.
--    `readiness()` is read by eleven surfaces and `block/[id]` renders
--    "Cannot be taken until PR-0xxx closes" over 33 of the 76 open jobs.
--    **Driven 2026-09-25, before this column existed: SC-0115 — blocked by
--    IN-0122, which is HELD — was taken by calling `takeJob` directly, and the
--    record moved. "Taken — the clock is running."** The page hides the
--    control; hiding is not refusing.
--
-- ⛔ SO THE GRAPH HAS TO BE IN THE TABLE, BECAUSE `takeJob`'s OWN DOCTRINE IS
--    "THE GUARD IS THE `WHERE` AND THERE IS NO `if` ABOVE IT". *A guard written
--    as an `if` over the in-memory record is a guard a second caller walks
--    past, which is the whole shape of the fault above.*
--
-- ⚑ LABELS, NOT IDS, AND THAT IS DELIBERATE. `Brick.dependsOn` has been
--    `string[]` of brick CODES since round ten, the cutter's drafts speak in
--    them, and every one of the eleven surfaces reads them. A uuid[] here would
--    need a translation at every boundary and would be a second name for a
--    thing that already has one.
-- ⚑ AND NO FOREIGN KEY, FOR THE SAME REASON `notice_read` HAS NONE: a
--    dependency may name a job this store has never been told about, and a
--    constraint that refuses the write would lose the member's own ordering
--    rather than protect it. The guard treats an unknown code as satisfied,
--    exactly as `readiness()` does.

alter table jobs add column if not exists depends_on text[];

-- the guard asks "is anything I depend on still open", per job, on every take.
create index if not exists jobs_depends_on on jobs using gin (depends_on);
