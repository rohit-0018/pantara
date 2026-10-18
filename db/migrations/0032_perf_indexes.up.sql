-- 0032_perf_indexes · indexes from the round-25 performance audit (design/25-gaps/perf.md F-4, F-5, F-7, F-8, F-10, F-15, F-1)
create index if not exists conversation_members_company_idx on conversation_members (company_id) where left_at is null;   -- F-4, F-9
create index if not exists notifications_feed_idx on notifications (person_id, created_at desc) where in_product;         -- F-10
create index if not exists jobs_company_state_idx on jobs (company_id, state);                                           -- F-5
create index if not exists jobs_holder_state_idx on jobs (holder_company_id, state);                                     -- F-5, F-1
create index if not exists jobs_company_posted_idx on jobs (company_id, posted_at desc);                                 -- F-15
create index if not exists jobs_settled_field_idx on jobs (field_id, currency, confirmed_at desc)
  where state in ('confirmed', 'paid') and not decided_by_operator;                                                      -- F-7
create index if not exists jobs_settled_holder_idx on jobs (holder_company_id, confirmed_at desc)
  where state in ('confirmed', 'paid') and not decided_by_operator;                                                      -- F-8
-- the (company_id, state) / (holder_company_id, state) pair leads with the same column, so the single-column ones only add write cost
drop index if exists jobs_company_idx;
drop index if exists jobs_holder_idx;
