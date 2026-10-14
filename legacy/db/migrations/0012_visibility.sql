-- ─── ROUND 23 · G6 · THE FIFTH ACT NEEDS SOMEWHERE TO LAND ─────────────────
--
-- `rescope` widens a job's audience — the record's `visibility`, which
-- `types.ts` types as `public | society | room` — and until this column existed
-- the Studio's fifth control had nothing to change.
--
-- > # ⛔ **AND THIS IS A FILE OF ITS OWN FOR THE REASON THAT COST THIS ROW AN AFTERNOON.**
-- > *The statement was first APPENDED to `0011_posted.sql`, which `G5` had
-- > already run.* **A migration is recorded by VERSION, so a file that has run
-- > never runs again and everything added to it afterwards is dead text.**
-- > *The column did not exist, the overlay's `select` named it, every read of
-- > the jobs table threw — and the product carried on serving perfect pages
-- > from the generated record while the database it had just written to was
-- > unreadable.*
-- ⚑ **IT WAS INVISIBLE BECAUSE `hydrateJobs` CAUGHT AND DISCARDED THE ERROR.**
--    That `catch` says what it swallowed now. *`FOUND-NOT-FIXED` has said twice
--    that a silent fallback is a bug with a press release.*

alter table jobs add column if not exists visibility text;
