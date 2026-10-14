-- 0004_records · reverse of 0004_records.up.sql (schema only)
drop table if exists vouches;
drop function if exists vouches_confirmer_rule();
drop table if exists credentials;
drop table if exists record_view_opt;
drop table if exists record_views;
drop table if exists record_hidden_jobs;
drop table if exists record_pins;
drop table if exists record_sections;
drop table if exists record_visibility;
drop table if exists licences;
drop function if exists licences_not_self_confirmed();
drop table if exists documents;
alter table companies drop column if exists score_audience;
alter table companies drop column if exists summary;
alter table companies drop column if exists headline;
