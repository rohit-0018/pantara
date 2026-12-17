-- 0162_ready_jobs · undone: the confirmations, shortlists, measures and access lines go; jobs keep everything else.
alter table confirmations drop column if exists automatic;
drop table if exists job_shortlists;
drop table if exists terms_confirmations;
alter table jobs drop column if exists access;
alter table jobs drop column if exists measures;
