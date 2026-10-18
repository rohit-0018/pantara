-- 0032_perf_indexes · reverse of 0032_perf_indexes.up.sql
create index if not exists jobs_company_idx on jobs (company_id);
create index if not exists jobs_holder_idx on jobs (holder_company_id);
drop index if exists jobs_settled_holder_idx;
drop index if exists jobs_settled_field_idx;
drop index if exists jobs_company_posted_idx;
drop index if exists jobs_holder_state_idx;
drop index if exists jobs_company_state_idx;
drop index if exists notifications_feed_idx;
drop index if exists conversation_members_company_idx;
