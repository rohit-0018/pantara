-- 0114_owed_paused · an invoice owed to Pantara past its date pauses the account's money acts, not posting alone (Take-Rate §5.5: "an
-- owed-fee invoice locks the whole account", audit 2026-11-29), and the company is told once that it is paused: paused_told_at.
alter table invoices add column paused_told_at timestamptz null;
