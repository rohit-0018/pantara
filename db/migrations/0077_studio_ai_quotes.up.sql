-- 0077_studio_ai_quotes · a free check and a sized price before any Pantara AI run, and website previews (user decisions 2026-11-08)
alter table studio_ai_works add column html text null, add column credit_kind text null;
alter table studio_ai_works drop constraint studio_ai_works_kind_check;
alter table studio_ai_works add constraint studio_ai_works_kind_check check (kind in ('text', 'visual', 'site'));
alter table studio_ai_works drop constraint studio_ai_works_size_check;
alter table studio_ai_works add constraint studio_ai_works_size_check check (size in ('small', 'big', 'remake', 'standard', 'large'));
insert into credit_prices (kind, credits) values ('ai_work_small', 5), ('ai_work_std', 10) on conflict (kind) do nothing;
