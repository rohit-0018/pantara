-- 0021_direct_jobs · reverse of 0021_direct_jobs.up.sql
alter table jobs drop column if exists direct;
