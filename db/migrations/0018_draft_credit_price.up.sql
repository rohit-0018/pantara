-- 0018_draft_credit_price · a job drafted by the assistant from a description (SPEC §The assistant · 7) is metered like an answer:
-- one credit, shown before asking, refunded when it cannot draft.
insert into credit_prices (kind, credits) values ('draft', 1) on conflict (kind) do nothing;
