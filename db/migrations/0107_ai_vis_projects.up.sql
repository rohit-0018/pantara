-- 0107_ai_vis_projects · several brands per company (owner 2026-11-28: "yes we should track several brands"; GEO spec §31 "projects"): a
-- brand project holds its own business, competitors, prompts, runs and weekly schedule. Each company's existing AI-answers data moves into
-- one project named after its business, so nothing is lost and every run keeps its figures.
create table ai_vis_projects (
  id uuid primary key,
  company_id uuid not null references companies(id),
  name text not null check (length(name) between 1 and 80),
  market text null check (market is null or market ~ '^[A-Z]{2}$'),
  language text not null default 'en' check (language ~ '^[a-z]{2}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index ai_vis_projects_name on ai_vis_projects (company_id, lower(name)) where active;
create index ai_vis_projects_company on ai_vis_projects (company_id, created_at);

insert into ai_vis_projects (id, company_id, name)
select gen_random_uuid(), c.company_id, coalesce((select b.name from ai_vis_brands b where b.company_id = c.company_id and b.is_target and b.active limit 1), 'Main brand')
from (select company_id from ai_vis_brands union select company_id from ai_vis_prompts union select company_id from ai_vis_runs union select company_id from ai_vis_schedules) c;

alter table ai_vis_brands add column project_id uuid references ai_vis_projects(id);
alter table ai_vis_prompts add column project_id uuid references ai_vis_projects(id);
alter table ai_vis_runs add column project_id uuid references ai_vis_projects(id);
alter table ai_vis_schedules add column project_id uuid references ai_vis_projects(id) on delete cascade;
update ai_vis_brands t set project_id = p.id from ai_vis_projects p where p.company_id = t.company_id;
update ai_vis_prompts t set project_id = p.id from ai_vis_projects p where p.company_id = t.company_id;
update ai_vis_runs t set project_id = p.id from ai_vis_projects p where p.company_id = t.company_id;
update ai_vis_schedules t set project_id = p.id from ai_vis_projects p where p.company_id = t.company_id;
alter table ai_vis_brands alter column project_id set not null;
alter table ai_vis_prompts alter column project_id set not null;
alter table ai_vis_runs alter column project_id set not null;
alter table ai_vis_schedules alter column project_id set not null;

-- one business per project, a brand's name once per project
drop index ai_vis_brands_target;
drop index ai_vis_brands_name;
create unique index ai_vis_brands_target on ai_vis_brands (project_id) where is_target and active;
create unique index ai_vis_brands_name on ai_vis_brands (project_id, lower(name));
create index ai_vis_prompts_project on ai_vis_prompts (project_id, created_at);
create index ai_vis_runs_project on ai_vis_runs (project_id, created_at desc);
-- a weekly schedule per project
alter table ai_vis_schedules drop constraint ai_vis_schedules_pkey;
alter table ai_vis_schedules add primary key (project_id);
