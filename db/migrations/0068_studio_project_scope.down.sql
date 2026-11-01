drop index if exists assistant_threads_job_idx;
alter table assistant_threads drop column if exists job_id;
drop index if exists assistant_threads_project_idx;
alter table assistant_threads drop column if exists project_id;
