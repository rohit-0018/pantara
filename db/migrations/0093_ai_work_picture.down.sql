-- pictures go with the column that holds them; their files rows stay, unreferenced
delete from studio_ai_works where kind = 'photo';
alter table studio_ai_works drop constraint studio_ai_works_kind_check;
alter table studio_ai_works add constraint studio_ai_works_kind_check check (kind in ('text', 'visual', 'site'));
alter table studio_ai_works drop column picture_id;
