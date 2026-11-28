drop index if exists ai_vis_runs_cohort;
alter table ai_vis_prompts drop column if exists funnel, drop column if exists topic;
alter table ai_vis_runs drop column if exists figures, drop column if exists cohort;
