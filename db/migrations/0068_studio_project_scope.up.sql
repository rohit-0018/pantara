-- A Studio conversation opened from a project or a held job is about that one only (design/29 §Projects)
alter table assistant_threads add column project_id uuid references projects(id) on delete set null;
create index assistant_threads_project_idx on assistant_threads (company_id, person_id, project_id, created_at desc) where project_id is not null;
alter table assistant_threads add column job_id uuid references jobs(id) on delete set null;
create index assistant_threads_job_idx on assistant_threads (company_id, person_id, job_id, created_at desc) where job_id is not null;
