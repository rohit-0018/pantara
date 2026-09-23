-- ─── ROUND 23 · G5 · A JOB A MEMBER POSTED CARRIES WHAT THEY DECIDED ───────
--
-- ⛔ `G1b` GAVE A JOB ITS IDENTITY, ITS PARTIES AND ITS STATE. **A job a member
--    POSTS has nowhere to put what they chose** — the field, the type, the
--    title, the opening price and the payment shape are all on `DraftBrick` in
--    the Workshop and on `Brick` in the record, and in no column.
-- ⚑ NULLABLE, LIKE EVERY COLUMN SINCE `0006`: the 1,470 seeded jobs keep their
--    attributes in the generated record, and a null means "ask the record".
--    **A value means a member decided it.**
-- ⛔ AND MONEY DOES NOT MOVE. `R26` owns escrow. `price` is the consideration
--    STATED, nothing is held, and the surface says so.

alter table jobs add column if not exists domain       text;
alter table jobs add column if not exists type_code    text;
alter table jobs add column if not exists title        text;
alter table jobs add column if not exists brief        text;
alter table jobs add column if not exists price        bigint;   -- minor units? no: whole GBP, as the record holds it
alter table jobs add column if not exists timing       text;
alter table jobs add column if not exists upfront      double precision;
alter table jobs add column if not exists deadline     bigint;
alter table jobs add column if not exists posted_at    bigint;
alter table jobs add column if not exists transferable boolean;
