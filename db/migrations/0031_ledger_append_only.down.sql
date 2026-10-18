-- 0031_ledger_append_only · reverse of 0031_ledger_append_only.up.sql
alter table saved_searches drop column if exists seen_until;
drop trigger if exists ledger_entries_append_only on ledger_entries;
drop function if exists ledger_entries_append_only();
