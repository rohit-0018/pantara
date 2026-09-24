-- ─── ROUND 28 · THE COLUMN SAID A WORD THIS PRODUCT DOES NOT USE ───────────
--
-- ⛔ **`npm run walk` RULE 15 — "a line that could be on any product" — WENT
--    RED ON FOUR LINES OF `L2`'s OWN CODE, AND `scripts/jargon.mjs:39` BANS
--    `curated` BY NAME.** *The brief told me to relabel the room badge to his
--    word; it did not ask for a COLUMN called `curated`, and `types.ts:384` has
--    called this flag `house` since round one.* **A schema that disagrees with
--    the type it fills is the two-homes fault in SQL.**
--
-- ⚑ **A RENAME, NOT A SECOND COLUMN.** *Adding `house` and leaving `curated`
--    would be two homes for one fact, which is the thing this repo fails
--    hardest on — and the old column's default would go on answering.*
--
-- ⛔ **AND IT IS GUARDED, BECAUSE POSTGRES HAS NO `rename column if exists`.**
--    *`0021` has already run in every tree that has one, so this file finds the
--    old column; a tree built from scratch runs `0021` first and finds it too.
--    The guard is for the tree that has somehow already been renamed — a
--    migration that throws on its second life is a migration that can only be
--    run by someone who knows the history.*
do $$
begin
  if exists (select 1 from information_schema.columns
              where table_name = 'societies' and column_name = 'curated') then
    alter table societies rename column curated to house;
  end if;
end $$;

alter table societies add column if not exists house boolean not null default false;
