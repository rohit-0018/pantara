-- ─── ROUND 23 · G1b · A JOB BECOMES A ROW WITH ATTRIBUTES ──────────────────
--
-- ⛔ `R21`'s `D1` GAVE `jobs` TWO COLUMNS — `id` AND `label` — WHICH WAS
--    CORRECT: it moves identity and nothing else, and says so. `D2` then routed
--    **2,847 references — a job's `issuer` and `holder`** — to "round 23", and
--    `S21d` named the debt so the round that owns it would inherit a named
--    thing rather than a surprise. **This is that round, and these are those
--    2,847 keys.**
--
-- ⚑ MONEY STAYS OUT. `R26` owns settlement and 10,251 settlement references are
--    routed to it. *A round that migrates everything migrates nothing well.*

alter table jobs add column if not exists issuer uuid references members(id);
alter table jobs add column if not exists holder uuid references members(id);
-- the eight states, as `types.ts` names them
alter table jobs add column if not exists state  text;

-- ⛔ AN APPROVAL IS AN EVENT, AND `{issuer?: number, holder?: number}` IS A
--    SHAPE THAT CANNOT HOLD TWO OF THEM HONESTLY. *Both parties tick, neither
--    can tick for the other, and each tick happens at a time.* **So it is a
--    table: who ticked, on which side, and when.**
-- ⚑ `unique (job_id, by)` is the product's own rule in the schema: one tick per
--    side per job. Nobody ticks twice and nobody ticks for the other.
create table if not exists ticks (
  job_id    uuid not null references jobs(id)    on delete restrict,
  by        text not null check (by in ('issuer','holder')),
  member_id uuid not null references members(id) on delete restrict,
  at        bigint not null,
  unique (job_id, by)
);
create index if not exists ticks_job on ticks (job_id);
