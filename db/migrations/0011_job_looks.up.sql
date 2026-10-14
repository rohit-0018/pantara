-- 0011_job_looks · who else is looking at a job, in aggregate: one row per company per job per day, counted, never listed (SPEC §A job · 8).
create table job_looks (
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  day date not null default current_date,
  primary key (job_id, company_id, day)
);
create index job_looks_job_day_idx on job_looks (job_id, day);
