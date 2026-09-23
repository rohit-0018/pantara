-- ─── ROUND 23 · G4 · A MEMBER CAN SPEAK TO A MEMBER, AND THE ROOM KEEPS IT ─
--
-- ⛔ `D1` GAVE `rooms` AN IDENTITY AND `D2` ROUTED THE REST HERE: a room's
--    venture, project and society, a message's author, job and project, and
--    **the non-computed half of the 265 memberships.**
--
-- ⚑ A VENTURE ROOM'S MEMBERSHIP IS DERIVED FROM WHO HOLDS ITS BRICKS —
--    `types.ts` says so — and `D2` classed those as COMPUTED, which no foreign
--    key can constrain. **The rows written here are the ones the record STORES**,
--    and the derivation stays where it is.
--
-- ⛔ AND THE MEMBERSHIP IS THE GUARD, WHICH IS WHY IT IS A TABLE AND NOT A
--    DERIVATION AT READ TIME: `writeToRoom`'s `where exists (…)` is the thing
--    that stops a member writing into a room they are not in, and a guard has
--    to be a row.

alter table rooms add column if not exists kind    text;
alter table rooms add column if not exists title   text;
alter table rooms add column if not exists venture uuid references ventures(id);
alter table rooms add column if not exists project uuid references projects(id);
alter table rooms add column if not exists society uuid references societies(id);

create table if not exists room_members (
  room_id   uuid not null references rooms(id)   on delete restrict,
  member_id uuid not null references members(id) on delete restrict,
  unique (room_id, member_id)
);
create index if not exists room_members_member on room_members (member_id);

create table if not exists messages (
  id      uuid primary key,
  label   text not null unique,
  room_id uuid not null references rooms(id)    on delete restrict,
  author  uuid not null references members(id)  on delete restrict,
  body    text not null,
  at      bigint not null,
  -- §AG9 · anything that can reference a job can reference a project
  brick   uuid references jobs(id),
  block   uuid references projects(id)
);
create index if not exists messages_room on messages (room_id, at);
