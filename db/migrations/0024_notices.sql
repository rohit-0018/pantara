-- ─── ROUND 28 · L5 · THE BELL ──────────────────────────────────────────────
--
-- > ⛔ **THE LAW THE ROW SHAPES THIS AROUND, IN FULL:** *"the moment a
-- > notification exists to bring someone back rather than because something
-- > happened, the record it is attached to becomes suspect. Every notice names
-- > the row with an id that caused it · what it changed for THIS member · and
-- > then stops."* **One question: if nobody opened the product for a week, would
-- > this still have happened, at this moment, in this order?**
--
-- ── ⛔ ① A LIKE HAD NO MOMENT, AND THAT IS A SCHEMA FINDING ────────────────
--
-- *`0002_posts.sql` created `post_likes` as two uuids. `0005_likes.sql` added
-- the unique pair and the referential action and deliberately took neither half
-- of the other's job.* **Nothing on that table says WHEN.**
--
-- ⛔ **SO IT IS NULLABLE, AND THE 1,086 SEEDED PAIRS KEEP THEIR `null`.** *A
-- generated like has no moment, and a backfill from the post's own `at` would
-- invent one.* **A like with no `at` produces NO NOTICE**, which is the law
-- working rather than a gap: it cannot answer the question above, so it is
-- refused. `likePost` stamps every one written from here on.
alter table post_likes add column if not exists at bigint;

-- ── ② WHAT THIS MEMBER HAS READ ───────────────────────────────────────────
--
-- ⛔ **ONE ROW PER NOTICE PER MEMBER, NOT A WATERMARK.** *A single "seen up to"
-- timestamp cannot express reading one notice and leaving the one beneath it —
-- and the row's own end is that pressing ONE notice takes you to ONE thing.*
--
-- ⚑ **`notice` IS THE DERIVED ID OF THE CAUSING ROW, AS TEXT, AND THAT IS THE
--    WHOLE POINT.** *`like:p-0031:ines`, `message:<uuid>`, `standing:<uuid>` —
--    it is built from the row that caused the notice, so a notice that cannot
--    name its cause cannot be stored here either.* **The law is enforced by the
--    primary key rather than by a comment.**
-- ⛔ *No foreign key, because the four causes live on four different tables and
--    a column that references one of them would quietly forbid the other three.
--    The id is a NAME, and `lib/db/notices.ts` is the one place that builds it.*
create table if not exists notice_read (
  member_id uuid   not null references members(id) on delete restrict,
  notice    text   not null,
  at        bigint not null,
  primary key (member_id, notice)
);
create index if not exists notice_read_member on notice_read (member_id);
