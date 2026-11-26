-- 0092_ai_work_office · a Pantara AI piece kept as a Word, Excel or PowerPoint file too (Studio as Claude, 2026-11-26): the model's file
-- spec ({ kind, spec }), rendered by core/engine/office.ts when the member downloads it; null for a piece that is only text, a drawing or a page.
alter table studio_ai_works add column office jsonb;
