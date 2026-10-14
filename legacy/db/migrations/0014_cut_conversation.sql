-- ─── ROUND 24 · H3 · THE BACK AND FORTH IS ROWS ────────────────────────────
--
-- ⛔ **THE ANALYST HOLDS NOTHING BETWEEN TURNS, AND A CONVERSATION THAT ENDS IN
--    A COMMITMENT MUST BE A RECORD** — because what was agreed is the thing
--    both parties later argue about, which is this product's entire subject.
--
-- ⚑ A CUT IS THE CONVERSATION. It carries the objective, the path that produced
--    it, its confidence and the rows AS THEY STAND — corrected in place, so the
--    surface reads one row rather than replaying a log to find the present.
-- ⛔ AND EVERY TURN IS KEPT BESIDE IT, INCLUDING THE ONES THAT CHANGED NOTHING.
--    *A correction the cutter refused is the most interesting turn in the
--    conversation: it is the sentence that would have become a template.*

create table if not exists cuts (
  id         uuid primary key,
  member_id  uuid not null references members(id) on delete restrict,
  objective  text not null,
  path       text not null,           -- template | model | operator
  confidence double precision not null,
  source     text not null,           -- the template's label, or the provider's
  rows       jsonb not null,          -- the draft as it stands, corrections applied
  -- ⛔ WHEN IT STOPPED BEING A DRAFT. Null while it is still a conversation; a
  --    value means the member agreed and the jobs exist.
  agreed_at  bigint,
  created_at bigint not null,
  moved_at   bigint not null
);
create index if not exists cuts_member on cuts (member_id, moved_at desc);

create table if not exists cut_turns (
  id       uuid primary key,
  cut_id   uuid not null references cuts(id) on delete restrict,
  by       text not null check (by in ('member','analyst')),
  body     text not null,
  -- ⛔ WHAT CHANGED, AS A COUNT AND NOT AS A DIFF. *A diff of nine rows is a
  --    thing nobody reads; "one job dropped, eight left" is the sentence a
  --    member would say.* Null on a member's own turn.
  changed  text,
  at       bigint not null
);
create index if not exists cut_turns_cut on cut_turns (cut_id, at);
