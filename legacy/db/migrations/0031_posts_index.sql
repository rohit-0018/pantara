-- ─── ROUND 38 · N1 · THE FOUR COLUMNS THE WIRE ORDERS AND FILTERS BY ───────
--
-- ⛔ **THE `posts` TABLE CARRIED NO INDEX AT ALL.** *Driven 2026-09-25:
--    `grep -rn "alter table posts" db/` exits 1 with no output, and the one
--    `create index` in `0002_posts.sql` is on a DIFFERENT table, `post_likes`.*
--
-- ⚑ **AND THIS CODEBASE KNOWS HOW TO WRITE ONE — 24 of them across 19 of its 30
--    migrations.** *It is this table specifically that has none, which is why
--    the fault survived: it does not look like an oversight in a codebase that
--    never indexes, it looks like an oversight in one that always does.*
--
-- ⛔ `at desc` MATCHES THE ORDER THE READ ASKS FOR. *`postsFromDb` ends
--    `order by p.at desc`; an ascending index is usable for that but a
--    descending one is what the planner wants when the query is also LIMITed,
--    which is the shape the next commit gives it.*

create index if not exists posts_at      on posts (at desc);
-- the Wire asks "what are the replies to this post" once per rendered row
create index if not exists posts_parent  on posts (parent);
-- and the lenses filter by who wrote it and which room it was written in
create index if not exists posts_author  on posts (author);
create index if not exists posts_society on posts (society);
