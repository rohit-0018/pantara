-- MIG-02 (QA 17 Dec): operators' edits are set aside in migration_stash, so the next up gives them back and seed:system still skips them.
create schema if not exists migration_stash;
drop table if exists migration_stash.cut_templates_0155;
create table migration_stash.cut_templates_0155 as select label, edited_at, edited_by from cut_templates where edited_at is not null;
drop table cut_template_outcomes;
alter table cut_templates drop column edited_by;
alter table cut_templates drop column edited_at;
