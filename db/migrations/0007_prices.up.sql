-- 0007_prices · price views, alerts and daily stats; subscriptions; visibility scans (design/05 §Prices, §Premium, §SEO)

create table price_views (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  name text not null,
  params jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index price_views_company_idx on price_views (company_id);

create table price_alerts (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  field_id text not null references fields(id),
  metric text not null default 'p50' check (metric in ('p50', 'p25', 'p75')),
  direction text not null check (direction in ('above', 'below')),
  threshold bigint not null,
  currency text not null default 'GBP',
  last_fired_at timestamptz null,
  last_value bigint null,
  created_at timestamptz not null default now()
);
create index price_alerts_company_idx on price_alerts (company_id);

-- a daily snapshot so "a figure moves when real work settles" can be shown as movement
create table price_stats_daily (
  day date not null,
  field_id text not null references fields(id),
  currency text not null,
  n int not null,
  p25 bigint null,
  p50 bigint null,
  p75 bigint null,
  median_hours_to_accept int null,
  primary key (day, field_id, currency)
);

create table subscriptions (
  id uuid primary key,
  company_id uuid not null references companies(id),
  plan_code text not null references plans(code),
  state text not null default 'active' check (state in ('pending', 'active', 'past_due', 'cancelled')),
  rail text not null,
  rail_ref text null,
  period_start timestamptz not null default now(),
  period_end timestamptz null,
  cancelled_at timestamptz null,
  created_at timestamptz not null default now()
);
create index subscriptions_company_idx on subscriptions (company_id, created_at desc);

alter table plans add column caps jsonb not null default '{}'::jsonb;
insert into plans (code, name, features, monthly_minor, currency, credits_monthly, caps) values
  ('operator', 'Operator', '{"fee_bps": 250, "seo_scan": true, "reach_depth": 3}', 4800, 'GBP', 2000, '{"open_jobs": 50, "projects": 20, "rooms": 10}'),
  ('house', 'House', '{"fee_bps": 250, "seo_scan": true, "reach_depth": 3}', 32000, 'GBP', 12000, '{"open_jobs": 500, "projects": 200, "rooms": 100}')
  on conflict (code) do nothing;
update plans set features = '{"fee_bps": 250, "seo_scan": false, "reach_depth": 2}', caps = '{"open_jobs": 10, "projects": 3, "rooms": 2}' where code = 'standard';

create table visibility_scans (
  id uuid primary key,
  company_id uuid not null references companies(id),
  requested_by uuid not null references persons(id),
  state text not null default 'queued' check (state in ('queued', 'running', 'done', 'failed')),
  markets jsonb not null default '[]'::jsonb,
  site text null,
  findings jsonb null,
  proposed_jobs jsonb null,
  error text null,
  engine_call_id uuid null references engine_calls(id),
  credits int not null default 0,
  created_at timestamptz not null default now(),
  done_at timestamptz null
);
create index visibility_scans_company_idx on visibility_scans (company_id, created_at desc);
