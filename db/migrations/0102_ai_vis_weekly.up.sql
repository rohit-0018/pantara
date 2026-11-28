-- AI answers asked again every week (GEO spec, questions-2026-11-27 §15; design/31 G12): a row is the company's weekly run, switched on by
-- a member of it; none is off. `next_at` is when the hourly job (seo.weekly) next starts it, charged as a run the member started.
create table ai_vis_schedules (
  company_id uuid primary key references companies(id) on delete cascade,
  person_id uuid not null references persons(id),
  repeats smallint not null default 1 check (repeats between 1 and 3),
  next_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index ai_vis_schedules_next_idx on ai_vis_schedules (next_at);
