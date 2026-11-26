-- 0093_ai_work_picture · a Pantara AI piece made as a raster picture (Studio as Claude, 2026-11-26): kind 'photo', its bytes a files row
-- (kind ai_picture, the company's own, served at /f/<id>) made by core/engine/images.ts; null for every other piece.
alter table studio_ai_works add column picture_id uuid references files(id);
alter table studio_ai_works drop constraint studio_ai_works_kind_check;
alter table studio_ai_works add constraint studio_ai_works_kind_check check (kind in ('text', 'visual', 'site', 'photo'));
