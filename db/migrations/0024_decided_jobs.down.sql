-- 0024_decided_jobs · reverse of 0024_decided_jobs.up.sql (the neutral withdrawn_reason stays; the reason lives on in holds.decision_reason)
alter table jobs drop column if exists decided_by_operator;
