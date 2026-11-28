-- 0104_project_sold_jobs · the bricks a company sells, overviewed inside its own project (client call 2026-11-26, 40:14: "I run a plumbing
-- company, I have a corporate profile and I sell plumbing bricks. You need to be able to overview all of that inside a project"). A job
-- the project's company holds (took on the market, in anyone's project) is attached to its own project; its payments and its customer are
-- read from the job and its hold. Gone with the project or the job.
create table project_sold_jobs (
  project_id uuid not null references projects(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  added_by uuid not null references persons(id),
  created_at timestamptz not null default now(),
  primary key (project_id, job_id)
);
create index project_sold_jobs_job on project_sold_jobs (job_id);
