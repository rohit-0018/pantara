-- 0163_ai_guardrails · down: the AI log stays in the event log; only the switch and its index go.
drop index if exists events_ai_company_idx;
alter table studio_plans drop column auto_held_why;
alter table studio_plans drop column auto_post_by;
alter table studio_plans drop column auto_post;
