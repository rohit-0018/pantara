drop index invoices_owed_idx;
alter table invoices drop column void_reason;
alter table invoices drop column paid_ref;
alter table invoices drop column due_at;
