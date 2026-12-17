-- 0160_plans_in_project · down: the plans made for projects that had none are left (they are ordinary plans now).
drop table business_notes;
drop table project_ideas;
drop table studio_plan_waits;
alter table studio_plans drop column due_on;
alter table studio_plans drop column title;
alter table studio_plans drop column success_measure;
alter table studio_plans drop column period_start;
alter table studio_plans drop column cadence;
