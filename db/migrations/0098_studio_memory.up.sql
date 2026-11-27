-- 0098_studio_memory · what the Studio remembers about a person, as Claude's memory does (design/31 G5): short facts the person can see in
-- Settings and forget one by one, kept per person and per company (a person acting for two companies has two memories), read into every
-- Studio turn. A person can switch it off: nothing is read or saved then.
create table agent_memories (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  body text not null check (length(body) between 3 and 300),
  thread_id uuid null references assistant_threads(id) on delete set null,
  created_at timestamptz not null default now(),
  forgotten_at timestamptz null
);
create index agent_memories_live on agent_memories (person_id, company_id, created_at desc) where forgotten_at is null;
alter table persons add column studio_memory boolean not null default true;
