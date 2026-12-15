-- Checklist items 7, 8, 10 and 12 (2026-12-14): Rules. A Rule is a line the owner wants kept on one project, read on the weekly checks
-- that already run: how often AI assistants name the business (the weekly AI answers), and how many problems the website check finds.
-- When the line is crossed the Rule does what the owner chose: tell them, put the work on the to-do list, or start the work within the
-- limits (a pot, its per-item limit, the plan's open jobs, the readiness check).
create table project_rules (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  created_by uuid not null references persons(id),
  -- what is watched: 'ai_mentions' (the share of AI answers that name the business, a percent) or 'site_problems' (failed website checks)
  watch text not null check (watch in ('ai_mentions', 'site_problems')),
  -- the website the weekly checks read, as a bare host
  host text not null check (length(host) between 1 and 253),
  -- the line: at least this percent for ai_mentions, at most this many problems for site_problems
  line integer not null check (line >= 0 and line <= 1000),
  action text not null check (action in ('tell', 'suggest', 'start')),
  -- a Rule is a switch (item 8)
  active boolean not null default true,
  -- the work suggested or started when the line is crossed: a Market job
  work_title text null check (work_title is null or length(work_title) between 3 and 160),
  work_brief text null check (work_brief is null or length(work_brief) <= 4000),
  work_field_id text null,
  work_criteria jsonb not null default '[]',
  work_price_minor bigint null check (work_price_minor is null or work_price_minor > 0),
  currency text not null default 'GBP',
  work_days integer null check (work_days is null or work_days between 1 and 365),
  -- what the last check found: 'unknown' until the first, then 'kept' or 'crossed'
  state text not null default 'unknown' check (state in ('unknown', 'kept', 'crossed')),
  last_value integer null,
  checked_at timestamptz null,
  crossed_at timestamptz null,
  -- the work waits on the owner, on the to-do list (Suggest the work, or Start the work held back), and why it was held back
  waiting boolean not null default false,
  held_why text null,
  -- the job the Rule last posted
  job_id uuid null references jobs(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index project_rules_project on project_rules (project_id);
create index project_rules_watch on project_rules (company_id, watch, host) where active;
