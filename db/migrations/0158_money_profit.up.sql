-- Checklist 42 and 66 (2026-12-17): Money & profit. Until Xero, QuickBooks or sales data is connected, the owner's own estimates, one row
-- per project, every figure in it marked Estimate wherever it is shown; and what each plan brought in, recorded by the owner.
create table project_estimates (
  project_id uuid primary key references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  currency text not null,
  -- what is sold, in a few words: "cup of coffee"
  item text null check (item is null or length(item) <= 80),
  -- a null figure was not given: it is said as missing, never taken as 0
  price_minor bigint null check (price_minor >= 0),
  unit_cost_minor bigint null check (unit_cost_minor >= 0),
  fixed_monthly_minor bigint null check (fixed_monthly_minor >= 0),
  sales_per_month numeric(12, 3) null check (sales_per_month >= 0),
  cash_minor bigint null check (cash_minor >= 0),
  -- the card or payment fee on a sale, in basis points of the price (290 = 2.9%)
  fee_bp integer null check (fee_bp between 0 and 5000),
  updated_by uuid null references persons(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index project_estimates_company on project_estimates (company_id);

-- What a plan brought in, as the owner counts it: 40 bookings, 120 sign-ups. Spent comes from Pantara's records; this is the other half.
create table plan_results (
  plan_id uuid primary key references studio_plans(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  count numeric(14, 2) not null check (count >= 0),
  unit text not null check (length(unit) between 1 and 40),
  updated_by uuid null references persons(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index plan_results_project on plan_results (project_id);
