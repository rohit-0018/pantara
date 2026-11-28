-- 0109_ai_vis_experiments · did the change work (GEO spec §6.5, §25): an opportunity marked done becomes an experiment with its baseline run
-- and the prompts it aims at; later runs of the brand are compared with the baseline on those prompts, in the spec's careful words
-- ("associated", never "caused"). And a run's report can be shared by link, private until its company shares it (Block 8's pattern).
create table ai_vis_experiments (
  id uuid primary key,
  company_id uuid not null references companies(id),
  project_id uuid not null references ai_vis_projects(id) on delete cascade,
  opportunity_key text not null check (length(opportunity_key) between 1 and 600),
  title text not null check (length(title) between 1 and 300),
  prompts text[] not null default '{}',
  baseline_run_id uuid not null references ai_vis_runs(id),
  implemented_at timestamptz not null default now(),
  created_by uuid not null references persons(id),
  created_at timestamptz not null default now()
);
create index ai_vis_experiments_project on ai_vis_experiments (project_id, implemented_at desc);
create unique index ai_vis_experiments_once on ai_vis_experiments (project_id, opportunity_key, baseline_run_id);
alter table ai_vis_runs add column share_id text null unique check (share_id ~ '^[A-Za-z0-9]{12}$'), add column shared_at timestamptz null;
