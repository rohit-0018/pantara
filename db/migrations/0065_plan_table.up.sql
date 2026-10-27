-- 0065_plan_table · Week 3 close, Lane G (2026-10-26): the plan table of Pantara-Plans.pdf p1–p2. The plan coded 'standard' is called Free (p1 "FREE £0").
-- Open jobs (bricks) at once 3 / 20 / no limit; open projects (blocks) at once 1 / 3 / no limit; saved searches 3 / 20 / no limit; jobs one Studio brief
-- is cut into 9 / 40 / no limit; templates 3 / no limit / no limit. A null cap has no limit. Free's search alerts come once a day, the others' at once;
-- how many are viewing a job and the further market filters are Operator and House.
update plans set name = 'Free', caps = caps || '{"open_jobs": 3, "projects": 1, "searches": 3, "studio_jobs": 9, "templates": 3}'::jsonb,
  features = features || '{"instant_alerts": false, "look_counts": false, "more_filters": false}'::jsonb where code = 'standard';
update plans set caps = caps || '{"open_jobs": 20, "projects": 3, "searches": 20, "studio_jobs": 40, "templates": null}'::jsonb,
  features = features || '{"instant_alerts": true, "look_counts": true, "more_filters": true}'::jsonb where code = 'operator';
update plans set caps = caps || '{"open_jobs": null, "projects": null, "searches": null, "studio_jobs": null, "templates": null}'::jsonb,
  features = features || '{"instant_alerts": true, "look_counts": true, "more_filters": true}'::jsonb where code = 'house';
