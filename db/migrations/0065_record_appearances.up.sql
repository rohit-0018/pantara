-- 0065_record_appearances · Week 3 close, Lane C5 (2026-10-26): your views and searches over time (Pantara-Plans.pdf p2 "BEING SEEN").
-- A company came up on the first page of the directory or search for a signed-in member of another company: once per searcher a day.
-- Deleted after 365 days with the views (core.sweep).
create table record_appearances (
  company_id uuid not null references companies(id) on delete cascade,
  searcher_person_id uuid not null references persons(id) on delete cascade,
  day date not null default current_date,
  primary key (company_id, day, searcher_person_id)
);
create index record_appearances_day_idx on record_appearances (day);
