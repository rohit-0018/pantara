-- ─── ROUND 21 · D3 · THE WIRE'S POSTS ARE ROWS ──────────────────────────────
--
-- ⛔ EVERY NEW COLUMN POINTS AT AN ID, WHICH IS `D1`'s RULE AND WAS THE SEAM
--    `S21a` FOUND. `D1` carries "new columns written from this round on point
--    at the id"; this is the round's first new table and it said nothing. The
--    generated array's `author` is a HANDLE — that is the thing being migrated
--    away from, not the shape to copy.
--
-- ⚑ AND `REFERENCES members(label)` WOULD HAVE BEEN LEGAL POSTGRES, so "it has
--    a foreign key" never disambiguated it. Every key below points at `(id)`.

create table if not exists posts (
  id        uuid primary key,
  label     text not null unique,                       -- the array's own `p-0031`
  author    uuid not null references members(id),
  kind      text not null,
  body      text not null,
  deferred  text,
  brick     uuid references jobs(id),
  block     uuid references projects(id),
  -- ⛔ S21b: declared in types.ts, used 0 times, in none of D2's classes and
  --    named by no row until the seam audit. A column that is empty now is the
  --    cheapest possible thing to get permanently wrong, and it sits on the one
  --    table this round creates — so it gets its key here, where it is free.
  venture   uuid references ventures(id),
  person    uuid references members(id),
  parent    uuid references posts(id),
  -- ⚑ `everyone` is a SENTINEL, not a reference, so it cannot be a uuid column.
  --    The society id moves to its own nullable key and the sentinel becomes the
  --    absence of one — which is what it always meant.
  society   uuid references societies(id),
  price     bigint,                                     -- minor units, per BACKEND.md
  deadline  bigint,
  at        bigint not null,
  house     boolean not null default false,
  chart     jsonb,
  outside_event jsonb
);

-- ⛔ THE LIKES ARE A JOIN, NOT A COLUMN. `Post.likes` is `string[]` — 1,086
--    pairs — and storing that as JSON is the decision that makes `D7` a rewrite
--    instead of an insert.
-- ⚑ THIS ROW CREATES THE TABLE AND SEEDS ITS PAIRS BECAUSE ITS OWN EXIT
--    CONDITION NEEDS THEM: the feed comparison is field-for-field and
--    `post.likes` drives `liked`, the visible tally and every reply row's count.
--    `D7` adds the uniqueness and the write path. Creation here, constraint
--    there, and neither row claims the other's half.
create table if not exists post_likes (
  post_id   uuid not null references posts(id),
  member_id uuid not null references members(id)
);
create index if not exists post_likes_post on post_likes (post_id);
