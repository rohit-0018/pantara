-- What the holder hands over when it delivers (status report 2026-12-11, B16): a note, a link to the work, a file, any of them. Read by the
-- job's two sides and an operator deciding a dispute, never by anyone else (core/files fileForViewer, kind job_delivery).
create table job_deliveries (
  id uuid primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  note text check (char_length(note) <= 2000),
  link text check (char_length(link) <= 500 and link ~* '^https?://'),
  file_id uuid references files(id) on delete set null,
  created_at timestamptz not null default now()
);
create index job_deliveries_job on job_deliveries (job_id, created_at);
create index job_deliveries_file on job_deliveries (file_id) where file_id is not null;
