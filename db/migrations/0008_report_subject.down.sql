-- 0008_report_subject · reverse of 0008_report_subject.up.sql
drop index if exists reports_subject_company_idx;
alter table reports drop column if exists subject_company_id;
