-- 0078_fee_outside · Take-Rate §5.8: "the fee is on the full price however it is paid". A job paid outside Pantara (hold 'none') holds
-- nothing, so its fee is Pantara's own invoice to the poster, issued when the job is taken and due 14 days later; a raise fee is owed the
-- same way. An operator records each one paid (with the transfer's reference) or void (with the reason); an overdue one pauses posting.
alter table invoices add column due_at timestamptz null;
alter table invoices add column paid_ref text null check (paid_ref is null or char_length(paid_ref) between 1 and 200);
alter table invoices add column void_reason text null check (void_reason is null or char_length(void_reason) between 1 and 500);
-- raise invoices issued before this migration fall due 14 days after their issue
update invoices set due_at = issued_at + interval '14 days' where kind = 'raise' and state = 'issued' and due_at is null;
create index invoices_owed_idx on invoices (to_company_id, due_at) where state = 'issued' and hold_id is null;
