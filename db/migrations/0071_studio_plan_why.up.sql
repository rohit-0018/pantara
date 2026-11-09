-- A model cut's reasons, kept with the plan so its card says why this many jobs (client call 2026-11-04).
alter table studio_plans add column why text, add column assumed text;
