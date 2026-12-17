-- 0163_ai_guardrails · Checklist Part 5 items 54-58, 62-65 (design/54-ai-guardrails.md).
-- A repeating plan posts its new period's jobs on its own only when the owner switches that on (item 58.2): off until then, and the owner
-- who switched it on is the one it posts as. When the limits hold it back, the reason is kept for the to-do list until it is posted.
-- Pantara AI's actions, its watch and its undos are events in the one event log (item 64: ai.acted, ai.watched, ai.undone), not a table.
alter table studio_plans add column auto_post boolean not null default false;
alter table studio_plans add column auto_post_by uuid null references persons(id) on delete set null;
alter table studio_plans add column auto_held_why text null check (auto_held_why is null or length(auto_held_why) between 1 and 300);
-- the AI log and the watch are read by kind for one company, newest first
create index events_ai_company_idx on events (actor_company_id, at desc) where name in ('ai.acted', 'ai.undone', 'ai.watched');
