-- Versions of a Studio conversation (design/31 G9, branching): an edited or retried message sets the old one and everything after it aside
-- here, whole, instead of deleting it; the member switches between the versions as in Claude (‹ 1/2 ›). `after_turn_id` is the last turn
-- the versions share (null: from the conversation's start); `turns` the set-aside rows as they were. Gone with the conversation.
create table assistant_turn_branches (
  id uuid primary key,
  thread_id uuid not null references assistant_threads(id) on delete cascade,
  after_turn_id uuid null,
  turns jsonb not null,
  first_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index assistant_turn_branches_thread_idx on assistant_turn_branches (thread_id, after_turn_id);
