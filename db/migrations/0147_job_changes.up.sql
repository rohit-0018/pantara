-- Checklist items 14-15 (2026-12-14): either side of a taken job asks to change its price, deadline or checklist; the other agrees or
-- declines. One ask stands at a time. What it changes from is kept, so every agreed change reads on the job's record and its invoice.
create table job_changes (
  id uuid primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  -- what is asked; null: unchanged
  price bigint null check (price is null or price > 0),
  deadline timestamptz null,
  criteria jsonb null,
  note text null check (note is null or length(note) <= 1000),
  -- the terms when it was asked: { price, deadline, criteria }
  before jsonb not null,
  state text not null default 'proposed' check (state in ('proposed', 'agreed', 'declined', 'withdrawn')),
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  check (price is not null or deadline is not null or criteria is not null)
);
create unique index job_changes_open on job_changes (job_id) where state = 'proposed';
create index job_changes_job on job_changes (job_id, created_at);
