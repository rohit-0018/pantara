-- 0003_studio · reverse of 0003_studio.up.sql (schema only)
drop table if exists assistant_turns;
drop table if exists assistant_threads;
drop table if exists studio_plans;
drop table if exists credit_ledger;
drop table if exists credit_prices;
drop table if exists engine_calls;
drop table if exists cut_templates;
alter table plans drop column if exists credits_monthly;
alter table plans drop column if exists currency;
alter table plans drop column if exists monthly_minor;
