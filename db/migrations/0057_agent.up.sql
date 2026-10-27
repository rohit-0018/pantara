-- 0057_agent · The Studio as a conversation (design/29). A write the agent wants to make is a proposal: the act, its input exactly as the
-- member reads it on the card, the input's hash, the tier, and the member's own words that asked for it. Nothing runs until the member
-- presses Confirm, and the press runs the stored input, checked against its hash, as that person for that company, before it expires.
-- The Studio and the panel share one conversation table; a turn keeps its parts (text, tools read, cards, proposals, chips).
create table agent_proposals (
  id uuid primary key,
  thread_id uuid not null references assistant_threads(id) on delete cascade,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  act text not null,
  input jsonb not null,
  input_hash text not null,
  tier text not null check (tier in ('commit', 'money')),
  intent text not null,
  state text not null default 'pending' check (state in ('pending', 'running', 'done', 'refused', 'declined', 'expired')),
  outcome jsonb,
  expires_at timestamptz not null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index agent_proposals_thread on agent_proposals (thread_id, created_at);
create index agent_proposals_pending on agent_proposals (person_id, company_id) where state = 'pending';

alter table assistant_threads add column surface text not null default 'dock' check (surface in ('dock', 'studio'));
alter table assistant_threads add column plan_ids uuid[] not null default '{}';
alter table assistant_turns add column parts jsonb;
