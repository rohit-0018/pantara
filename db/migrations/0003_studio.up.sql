-- 0003_studio · cut templates, Studio plans, engine calls, credits, assistant threads (design/05 §Studio, §Assistant, §Premium; design/09)

alter table plans add column monthly_minor bigint not null default 0;
alter table plans add column currency text not null default 'GBP';
alter table plans add column credits_monthly int not null default 0;
update plans set credits_monthly = 360 where code = 'standard';

-- a written-up trade: the deterministic path of the Studio (design/09 §rules)
create table cut_templates (
  label text primary key,
  title text not null,
  field_id text not null references fields(id),
  matches text[] not null default '{}',
  rows jsonb not null default '[]'::jsonb,
  source text not null default 'platform',
  confidence numeric(4,3) not null default 0.5,
  company_id uuid null references companies(id),
  created_at timestamptz not null default now()
);

create table engine_calls (
  id uuid primary key,
  company_id uuid null references companies(id),
  person_id uuid null references persons(id),
  kind text not null,
  adapter text not null,
  model text not null,
  input_hash text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  cost_minor bigint not null default 0,
  currency text not null default 'GBP',
  latency_ms int not null default 0,
  outcome text not null check (outcome in ('answered', 'refused', 'error')),
  refusal_reason text null,
  created_at timestamptz not null default now()
);
create index engine_calls_company_idx on engine_calls (company_id, created_at desc);

create table credit_prices (
  kind text primary key,
  credits int not null
);
insert into credit_prices (kind, credits) values ('decompose', 4), ('answer', 1), ('search', 1), ('suggestion', 1), ('visibility', 12);

create table credit_ledger (
  id uuid primary key,
  company_id uuid not null references companies(id),
  delta int not null,
  balance_after int not null,
  reason text not null,
  engine_call_id uuid null references engine_calls(id),
  at timestamptz not null default now()
);
create index credit_ledger_company_idx on credit_ledger (company_id, at desc);

create table studio_plans (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  objective text not null,
  state text not null default 'draft' check (state in ('draft', 'refused', 'posted')),
  refusal_reason text null,
  path text null,
  from_label text null,
  rows jsonb not null default '[]'::jsonb,
  dependencies jsonb not null default '[]'::jsonb,
  estimate jsonb not null default '{}'::jsonb,
  engine_call_id uuid null references engine_calls(id),
  project_id uuid null references projects(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_plans_company_idx on studio_plans (company_id, updated_at desc);
create trigger studio_plans_updated before update on studio_plans for each row execute function set_updated_at();

create table assistant_threads (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  title text null,
  created_at timestamptz not null default now()
);

create table assistant_turns (
  id uuid primary key,
  thread_id uuid not null references assistant_threads(id),
  role text not null check (role in ('member', 'assistant')),
  body text not null,
  sources jsonb null,
  engine_call_id uuid null references engine_calls(id),
  credits int not null default 0,
  created_at timestamptz not null default now()
);
create index assistant_turns_thread_idx on assistant_turns (thread_id, created_at);
