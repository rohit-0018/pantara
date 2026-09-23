-- ─── ROUND 22 · E2 · THE EIGHT ANSWERS GET SOMEWHERE TO LAND ────────────────
--
-- ⛔ `D1` MOVED IDENTITY AND DELIBERATELY NOT ONE ATTRIBUTE, and said so in its
--    own words: "round 22 does not create the members table. It adds columns to
--    one that exists." **This is that sentence spent.**
--
-- ⚑ EVERY COLUMN IS NULLABLE AND THAT IS THE DESIGN, NOT AN OVERSIGHT. The 65
--    seeded members keep their attributes in the generated record — his ruling
--    is that the simulated accounts stay for now — so a null here means "ask
--    the record", and a value means "the member said so themselves". **The
--    resolver reads it exactly that way and nothing else has to know.**
--
-- ⛔ AND `consent` IS ONE JSONB COLUMN RATHER THAN NINE, WHICH IS A DECISION.
--    `Consent` has nine fields, six of them never asked (`E3`'s subject), and
--    they are read as a unit by every surface that reads them at all. *Nine
--    columns would be nine migrations the day `E3` asks the other six.*
--    ⚑ The cost is that no single consent field can carry a database
--    constraint. It is named here rather than discovered: the shape is checked
--    where it is written, in `lib/handles.ts`'s sibling and in `/api/join`.

alter table members add column if not exists name        text;
alter table members add column if not exists kind        text;
alter table members add column if not exists bio         text;
-- the twelve fixed fields, as the ids the Market already filters on
alter table members add column if not exists domains     jsonb;
alter table members add column if not exists capital     text;
alter table members add column if not exists consent     jsonb;
-- ⚑ when they joined. The seeded record carries `joinedAt` and a member who
--    walks in today has one too — it is the first fact about them that is not
--    a choice.
alter table members add column if not exists joined_at   bigint;
