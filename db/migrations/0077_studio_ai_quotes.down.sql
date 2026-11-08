-- 0077_studio_ai_quotes · reverse of 0077_studio_ai_quotes.up.sql
delete from credit_prices where kind in ('ai_work_small', 'ai_work_std');
delete from studio_ai_works where kind = 'site' or size in ('standard', 'large');
alter table studio_ai_works drop constraint studio_ai_works_size_check;
alter table studio_ai_works add constraint studio_ai_works_size_check check (size in ('small', 'big', 'remake'));
alter table studio_ai_works drop constraint studio_ai_works_kind_check;
alter table studio_ai_works add constraint studio_ai_works_kind_check check (kind in ('text', 'visual'));
alter table studio_ai_works drop column html, drop column credit_kind;
