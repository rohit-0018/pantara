-- 0076_studio_documents · a Studio turn that reads attached files (client call 2026-11-07, 01:45): its own price, since a PDF is many
-- times the tokens of a plain turn (design/09 §Attachments). The files themselves are never stored.
insert into credit_prices (kind, credits) values ('answer_doc', 5) on conflict (kind) do nothing;
