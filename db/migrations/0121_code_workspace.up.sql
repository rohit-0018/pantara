-- 0121_code_workspace · the Studio writes and runs code in a workspace kept with the conversation (Jamie, client chat 2026-12-01: "what
-- aspect of the ai doesnt let the studio write code directly into the terminal"; design/31 G11). One E2B sandbox per conversation: its id
-- is kept here to come back to it, it pauses itself when idle. On by default on Operator and House (owner 2026-12-01: "lets not make client
-- decide, on by default in certain tier"); Free keeps run_code for figures and charts.
create table agent_workspaces (
  thread_id uuid primary key references assistant_threads(id) on delete cascade,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  sandbox_id text not null,
  created_at timestamptz not null default now(),
  used_at timestamptz not null default now()
);
create index agent_workspaces_company on agent_workspaces (company_id, used_at desc);

update plans set features = features || '{"code_workspace": false}'::jsonb where code = 'standard';
update plans set features = features || '{"code_workspace": true}'::jsonb where code in ('operator', 'house');
