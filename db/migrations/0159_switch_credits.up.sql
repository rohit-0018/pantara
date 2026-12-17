-- 0159_switch_credits · Switches, not paywalls (Checklist 43, 44): what each company allows when its month's credits run low, the month it
-- was warned at 80% and the month a top-up was asked for (each once a month), and the first time each kind of switch went on (its rough
-- monthly credits are shown before that, once). Whether background AI work is paused is never stored: it is read from the ledger.
create table company_credit_settings (
  company_id uuid primary key references companies(id) on delete cascade,
  auto_top_up boolean not null default false,
  top_up_cap integer not null default 0 check (top_up_cap >= 0 and top_up_cap <= 100000),
  warned_month text null check (warned_month ~ '^\d{4}-\d{2}$'),
  top_up_month text null check (top_up_month ~ '^\d{4}-\d{2}$'),
  top_up_credits integer not null default 0 check (top_up_credits >= 0),
  updated_at timestamptz not null default now()
);
create trigger company_credit_settings_updated before update on company_credit_settings for each row execute function set_updated_at();

create table switch_firsts (
  company_id uuid not null references companies(id) on delete cascade,
  kind text not null check (kind in ('site_watch', 'ai_answers', 'rule', 'repeating_plan', 'daily_brief', 'alerts', 'act_within_limits')),
  first_on_at timestamptz not null default now(),
  first_on_by uuid null references persons(id),
  primary key (company_id, kind)
);
