-- 0157_briefs_alerts · Checklist 38, 39 and 61: a project's weekly brief (on unless switched off), its daily brief (a switch, off), and
-- its instant alerts, each a switch with its own default. A brief is kept once per project, kind and period, so a retried job never
-- writes or sends it twice; an alert once per project, kind and key (a late job and its deadline, a pot and its month, a site and its day).
create table project_brief_settings (
  project_id uuid primary key references projects(id) on delete cascade,
  company_id uuid not null references companies(id),
  weekly boolean not null default true,
  daily boolean not null default false,
  updated_by uuid references persons(id),
  updated_at timestamptz not null default now()
);

create table project_alert_settings (
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id),
  kind text not null check (kind in ('job_late', 'pot_80', 'site_down', 'rule_crossed', 'cash_low', 'review_low')),
  "on" boolean not null,
  -- cash_low only: the line, in minor units of its currency
  threshold_minor bigint check (threshold_minor is null or threshold_minor >= 0),
  currency text,
  updated_by uuid references persons(id),
  updated_at timestamptz not null default now(),
  primary key (project_id, kind)
);

create table project_briefs (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id),
  kind text not null check (kind in ('weekly', 'daily')),
  -- '2026-W51' for a week, '2026-12-17' for a day (Europe/London)
  period text not null,
  -- [{ section, text, href }]: every line links to where it came from (Checklist 61)
  lines jsonb not null default '[]',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (project_id, kind, period)
);
create index project_briefs_latest on project_briefs (project_id, kind, created_at desc);

create table project_alerts (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id),
  kind text not null,
  key text not null check (length(key) between 1 and 200),
  title text not null check (length(title) between 1 and 200),
  body text,
  href text not null,
  created_at timestamptz not null default now(),
  unique (project_id, kind, key)
);
create index project_alerts_recent on project_alerts (project_id, created_at desc);
