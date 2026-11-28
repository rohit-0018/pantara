-- 0108_ai_vis_cohorts · trends that compare like for like (GEO spec §4.5, §8.2, §8.3, §27, §34): each run keeps the key of the exact prompt
-- versions it asked (two runs with one key are the same cohort) and, once closed, a frozen snapshot of its headline figures; a prompt carries
-- a topic and a funnel stage for comparisons by theme.
alter table ai_vis_runs add column cohort text null, add column figures jsonb null;
update ai_vis_runs r set cohort = (
  select left(encode(sha256(convert_to(string_agg(v.id, ',' order by v.id collate "C"), 'UTF8')), 'hex'), 16)
  from (select distinct o.prompt_version_id::text as id from ai_vis_observations o where o.run_id = r.id) v);
alter table ai_vis_prompts add column topic text null check (topic is null or length(topic) between 1 and 60),
  add column funnel text null check (funnel is null or funnel in ('awareness', 'discovery', 'consideration', 'comparison', 'purchase', 'post_purchase'));
create index ai_vis_runs_cohort on ai_vis_runs (project_id, cohort);
