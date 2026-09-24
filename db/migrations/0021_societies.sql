-- ─── ROUND 28 · L2 · A SOCIETY IS A ROW ───────────────────────────────────
--
-- ⛔ **DRIVEN: `0001_identity.sql:47` — the `societies` table is `id` and
--    `label`. TWO COLUMNS.** *Route, bar, cap, hidden members, content wall,
--    directory, curated: every one is a property of a fixture object,* **so no
--    act could check a bar even if a join act existed** — and the join control
--    was an `ActBtn` with `records=` and no `act`.
--
-- ── ⛔ ① A CAP OF NONE IS A REAL VALUE, AND HE RULED IT ────────────────────
--
-- **His words: *"some socities should not have a cap on members, there can be
-- unlimited members in each society."*** *A `cap` that is a plain number cannot
-- express that — `0` reads as "nobody may join" and a sentinel like `-1` is a
-- number pretending to be a word.* **So it is NULLABLE, and `null` is "no cap",
-- which is the one encoding a `where members < cap` cannot get wrong: the
-- comparison is simply absent.**
--
-- ── ⛔ ② `hideMembers` IS A LIVE READ GUARD AND HAS NO SAFE DEFAULT ────────
--
-- *It is read at `society/[id]/page.tsx:55` and `:114`, `societies/page.tsx:42`
-- and `record/[handle]/page.tsx:93, 826` — **true on three of the nine**.*
-- ⛔ **A SOCIETY A MEMBER CREATES MUST HAVE A VALUE, AND THE DEFAULT IS THIS
--    ROW'S DECISION: `false`.** *A room that hides its roster is a stronger
--    claim than a room that does not, and the stronger claim is the one
--    somebody should have to make on purpose.* **Creating a room does not
--    quietly make a secret one.**
alter table societies add column if not exists blurb        text;
alter table societies add column if not exists owner_id     uuid references members(id);
alter table societies add column if not exists created_at   bigint;
alter table societies add column if not exists route        text   not null default 'application';
-- the bar, as its own columns rather than a blob: every one of them is
-- compared in a `where`, and a blob is compared by being parsed.
alter table societies add column if not exists min_delivered int;
alter table societies add column if not exists min_standing  int;
alter table societies add column if not exists bar_capital   text;   -- comma-separated bands, or null
alter table societies add column if not exists bar_domains   text;   -- comma-separated domains, or null
alter table societies add column if not exists bar_kind      text;   -- 'person' | 'organisation', or null for either
alter table societies add column if not exists hide_members  boolean not null default false;
alter table societies add column if not exists content_wall  text    not null default 'members';
alter table societies add column if not exists in_directory  boolean not null default true;
-- ⛔ NULLABLE. See ① — `null` is "no cap", and that is his ruling.
alter table societies add column if not exists cap           int;
-- ⛔ THE CURATED FLAG ALREADY EXISTS AND THERE IS NOT A SECOND ONE.
--    *`types.ts:384 house: boolean` is `true` on FIVE of nine and false on four,
--    so migrating all nine as curated would make four rooms claim something
--    untrue.* **The seeder carries the fixture's own value.**
alter table societies add column if not exists curated      boolean not null default false;

-- ── ⛔ ③ THE ROSTER, WHICH IS WHAT A JOIN WRITES ───────────────────────────
--
-- ⚑ **ONE ROW PER MEMBER PER SOCIETY, AND `since` IS ON IT.** *"On the roster
--    when they come back tomorrow" is the row's own end, and a roster with no
--    date cannot say how long anybody has been in.*
create table if not exists society_members (
  society_id uuid   not null references societies(id) on delete restrict,
  member_id  uuid   not null references members(id)  on delete restrict,
  -- 'admin' for whoever made it, 'member' for everybody else
  role       text   not null default 'member',
  since      bigint not null,
  primary key (society_id, member_id)
);
create index if not exists society_members_member on society_members (member_id, since desc);
