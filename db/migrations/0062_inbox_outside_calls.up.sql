-- 0062_inbox_outside_calls · Week 3 close (2026-10-26). The Outside tab and Book a call (Scope p8 figure 8; SPEC §Messages · 8).
-- A held message the recipient dismissed from Outside: still held to its sender, never released by a later opening up.
alter table messages add column dismissed_at timestamptz null;
-- A call asked for in a two-company thread: a time the other side accepts or declines (prototype call page and "When suits you?").
create table calls (
  id uuid primary key,
  conversation_id uuid not null references conversations(id),
  from_company_id uuid not null references companies(id),
  to_company_id uuid not null references companies(id),
  proposed_by uuid not null references persons(id),
  starts_at timestamptz not null,
  note text null,
  link text null,
  state text not null default 'proposed' check (state in ('proposed', 'accepted', 'declined', 'cancelled')),
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  cancelled_by uuid null references persons(id),
  cancelled_at timestamptz null,
  replaces uuid null references calls(id),
  created_at timestamptz not null default now()
);
create index calls_to_idx on calls (to_company_id, state, created_at);
create index calls_conversation_idx on calls (conversation_id, created_at desc);
create index calls_replaces_idx on calls (replaces) where replaces is not null;
-- the Outside list and its count read only the held messages still waiting
create index messages_held_idx on messages (conversation_id, created_at desc) where state = 'held' and dismissed_at is null and deleted_at is null;
