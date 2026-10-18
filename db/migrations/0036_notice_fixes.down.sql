drop index if exists notifications_thread_idx;
alter table terms_versions drop column if exists announced_at;
drop table if exists email_reverts;
