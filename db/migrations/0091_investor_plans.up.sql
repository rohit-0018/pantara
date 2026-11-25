-- 0091_investor_plans · Pantara-Capital-Tab.pdf "Investors: two plans" (user direction 2026-11-25: per company, in GBP). Investor £199 a
-- month or £1,099 for six months, Investor Pro £499 or £2,749. A track of its own beside the company plan (Free, Operator, House): a company
-- may be on House and Investor Pro at once, so these are their own plans, subscriptions and column, never rows of `plans`.
-- raise_cap_minor: the largest raise the plan sees and backs, in the raise's own currency (Investor: 50,000; Pro: none).
create table investor_plans (
  code text primary key check (code in ('investor', 'investor_pro')),
  name text not null,
  monthly_minor bigint not null check (monthly_minor > 0),
  six_months_minor bigint null check (six_months_minor is null or six_months_minor > 0),
  currency char(3) not null default 'GBP',
  raise_cap_minor bigint null check (raise_cap_minor is null or raise_cap_minor > 0),
  position smallint not null
);
insert into investor_plans (code, name, monthly_minor, six_months_minor, raise_cap_minor, position) values
  ('investor', 'Investor', 19900, 109900, 5000000, 1),
  ('investor_pro', 'Investor Pro', 49900, 274900, null, 2);

create table investor_subscriptions (
  id uuid primary key,
  company_id uuid not null references companies(id),
  plan_code text not null references investor_plans(code),
  months integer not null default 1 check (months in (1, 6)),
  state text not null default 'pending' check (state in ('pending', 'active', 'past_due', 'cancelled')),
  rail text not null,
  rail_ref text null,
  period_start timestamptz null,
  period_end timestamptz null,
  cancelled_at timestamptz null,
  created_at timestamptz not null default now()
);
create index investor_subscriptions_company_idx on investor_subscriptions (company_id, created_at desc);
create unique index investor_subscriptions_one_pending_idx on investor_subscriptions (company_id) where state = 'pending';
create unique index investor_subscriptions_one_active_idx on investor_subscriptions (company_id) where state = 'active';

-- the plan the company is on now, moved only by premium's investor acts and the expiry job; the badge shows only if they choose (doc "Badges")
alter table companies add column investor_plan text null references investor_plans(code);
alter table companies add column show_investor_badge boolean not null default false;
