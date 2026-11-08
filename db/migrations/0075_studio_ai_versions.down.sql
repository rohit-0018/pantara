-- 0075_studio_ai_versions · reverse of 0075_studio_ai_versions.up.sql
delete from credit_prices where kind in ('ai_change_small', 'ai_change_big');
delete from studio_ai_works where state = 'quoted' or root_id is not null;
drop index if exists studio_ai_works_root_idx;
alter table studio_ai_works drop constraint studio_ai_works_state_check;
alter table studio_ai_works add constraint studio_ai_works_state_check check (state in ('running', 'done', 'failed'));
alter table studio_ai_works drop column root_id, drop column from_id, drop column version, drop column ask, drop column size, drop column note, drop column meta;
