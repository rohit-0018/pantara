-- Checklist items 9, 11-15 and 45 (2026-12-14): budget pots. A pot is a spending limit, in money, for people's work and ads, on one project:
-- one per plan, or one for the rest of the project. Pantara holds no money in it; money is held per job once someone is hired.
create table project_pots (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  -- the plan the pot covers; null: the project's jobs no other pot covers
  plan_id uuid null references studio_plans(id) on delete cascade,
  name text not null check (length(name) between 1 and 60),
  size_minor bigint not null check (size_minor >= 0),
  currency text not null,
  period text not null check (period in ('month', 'once')),
  -- unspent money carries over to the next month only when the owner switches it on (item 13)
  carry_over boolean not null default false,
  -- the pot's rule: Pantara AI may spend up to this per item without asking; 0 until the owner sets it, so Pantara always asks (item 12)
  ask_above_minor bigint not null default 0 check (ask_above_minor >= 0),
  -- the period the 80% warning was last sent for, so it is sent once ('2026-12' monthly, 'once')
  warned_for text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index project_pots_plan on project_pots (project_id, plan_id) where plan_id is not null;
create unique index project_pots_rest on project_pots (project_id) where plan_id is null;
create index project_pots_company on project_pots (company_id);

-- How far a manager may set a pot or its per-item rule (item 15); the owner sets anything. 0 until the owner says.
create table company_limits (
  company_id uuid primary key references companies(id) on delete cascade,
  managers_up_to_minor bigint not null default 0 check (managers_up_to_minor >= 0),
  currency text not null default 'GBP',
  updated_at timestamptz not null default now()
);
