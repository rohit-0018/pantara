-- 0073_studio_ai_works · a plan row done by Pantara AI instead of the market: the deliverable Claude wrote, and its price (client call 2026-11-07, P12)
create table studio_ai_works (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  plan_id uuid not null references studio_plans(id) on delete cascade,
  seq int not null,
  kind text not null check (kind in ('text', 'visual')),
  title text not null,
  body text null,
  svg text null,
  state text not null default 'running' check (state in ('running', 'done', 'failed')),
  credits int not null default 0,
  engine_call_id uuid null references engine_calls(id),
  error text null,
  claimed_at timestamptz null,
  created_at timestamptz not null default now(),
  finished_at timestamptz null,
  demo boolean not null default false
);
create index studio_ai_works_plan_idx on studio_ai_works (plan_id, seq, created_at desc);
insert into credit_prices (kind, credits) values ('ai_work', 25) on conflict (kind) do nothing;
