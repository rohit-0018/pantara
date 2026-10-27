-- 0057 down
alter table assistant_turns drop column if exists parts;
alter table assistant_threads drop column if exists plan_ids;
alter table assistant_threads drop column if exists surface;
drop table if exists agent_proposals;
