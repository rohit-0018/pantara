-- 0073_client_feedback_nov7 · reverse of 0073_client_feedback_nov7.up.sql
alter table studio_plans drop column if exists budget_minor, drop column if exists budget_currency;
drop table if exists project_collaborators;
alter table projects drop column if exists existing_business, drop column if exists business_context, drop column if exists reference_links;
drop table if exists studio_ai_works;
delete from credit_prices where kind in ('ai_work', 'ai_work_small', 'ai_work_std', 'ai_change_small', 'ai_change_big');
