-- 0075_studio_ai_versions · Pantara AI work kept as versions: free edits in the browser, and changes Claude makes for a sized price (client feedback 2026-11-08)
alter table studio_ai_works
  add column root_id uuid null references studio_ai_works(id) on delete cascade,
  add column from_id uuid null references studio_ai_works(id) on delete set null,
  add column version int not null default 1,
  add column ask text null,
  add column size text null check (size in ('small', 'big', 'remake')),
  add column note text null,
  add column meta jsonb null;
alter table studio_ai_works drop constraint studio_ai_works_state_check;
alter table studio_ai_works add constraint studio_ai_works_state_check check (state in ('quoted', 'running', 'done', 'failed'));
create index studio_ai_works_root_idx on studio_ai_works (root_id, version);
insert into credit_prices (kind, credits) values ('ai_change_small', 2), ('ai_change_big', 10) on conflict (kind) do nothing;
