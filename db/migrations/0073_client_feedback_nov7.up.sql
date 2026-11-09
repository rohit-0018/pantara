-- 0073_client_feedback_nov7 · client call 2026-11-07: Pantara AI work (quotes, versions, site previews), project brief and collaborators, a plan's budget
create table studio_ai_works (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  plan_id uuid not null references studio_plans(id) on delete cascade,
  seq int not null,
  kind text not null check (kind in ('text', 'visual', 'site')),
  title text not null,
  body text null,
  svg text null,
  html text null,
  state text not null default 'running' check (state in ('quoted', 'running', 'done', 'failed')),
  credits int not null default 0,
  credit_kind text null,
  engine_call_id uuid null references engine_calls(id),
  error text null,
  claimed_at timestamptz null,
  created_at timestamptz not null default now(),
  finished_at timestamptz null,
  root_id uuid null references studio_ai_works(id) on delete cascade,
  from_id uuid null references studio_ai_works(id) on delete set null,
  version int not null default 1,
  ask text null,
  size text null check (size in ('small', 'big', 'remake', 'standard', 'large')),
  note text null,
  meta jsonb null,
  demo boolean not null default false
);
create index studio_ai_works_plan_idx on studio_ai_works (plan_id, seq, created_at desc);
create index studio_ai_works_root_idx on studio_ai_works (root_id, version);
insert into credit_prices (kind, credits) values ('ai_work', 25), ('ai_work_small', 5), ('ai_work_std', 10), ('ai_change_small', 2), ('ai_change_big', 10) on conflict (kind) do nothing;

alter table projects
  add column existing_business boolean not null default false,
  add column business_context text null,
  add column reference_links jsonb not null default '[]'::jsonb;
create table project_collaborators (
  project_id uuid not null references projects(id) on delete cascade,
  person_id uuid not null references persons(id),
  added_at timestamptz not null default now(),
  primary key (project_id, person_id)
);

alter table studio_plans add column budget_minor bigint, add column budget_currency text;
