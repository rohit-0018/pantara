-- 0117_project_brick_looks · a brick opened on a project's map by a company other than its owner, counted once a day per company (client
-- call 2026-11-07, 16:18: "clicks on a project's bricks"; design/37 #12), as job_looks counts a job's page: the count is the disclosure,
-- never who. A posted brick is counted as a look at its job instead; this holds the plan's bricks not posted yet, by their map key.
create table project_brick_looks (
  project_id uuid not null references projects(id) on delete cascade,
  brick text not null check (char_length(brick) between 1 and 120),
  company_id uuid not null references companies(id) on delete cascade,
  day date not null default current_date,
  primary key (project_id, brick, company_id, day)
);
