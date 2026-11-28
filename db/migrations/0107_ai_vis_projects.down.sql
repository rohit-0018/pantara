-- back to one brand per company: only each company's first project survives the way down
delete from ai_vis_schedules s using ai_vis_projects p where p.id = s.project_id and p.id <> (select q.id from ai_vis_projects q where q.company_id = p.company_id order by q.created_at, q.id limit 1);
alter table ai_vis_schedules drop constraint ai_vis_schedules_pkey;
alter table ai_vis_schedules add primary key (company_id);
drop index ai_vis_brands_target;
drop index ai_vis_brands_name;
update ai_vis_brands b set active = false, is_target = false from ai_vis_projects p where p.id = b.project_id and p.id <> (select q.id from ai_vis_projects q where q.company_id = p.company_id order by q.created_at, q.id limit 1);
delete from ai_vis_brands b using ai_vis_projects p where p.id = b.project_id and p.id <> (select q.id from ai_vis_projects q where q.company_id = p.company_id order by q.created_at, q.id limit 1) and exists (select 1 from ai_vis_brands o where o.company_id = b.company_id and o.id <> b.id and lower(o.name) = lower(b.name)) and not exists (select 1 from ai_vis_mentions m where m.brand_id = b.id);
create unique index ai_vis_brands_target on ai_vis_brands (company_id) where is_target and active;
create unique index ai_vis_brands_name on ai_vis_brands (company_id, lower(name));
drop index if exists ai_vis_prompts_project;
drop index if exists ai_vis_runs_project;
alter table ai_vis_schedules drop column project_id;
alter table ai_vis_runs drop column project_id;
alter table ai_vis_prompts drop column project_id;
alter table ai_vis_brands drop column project_id;
drop table ai_vis_projects;
