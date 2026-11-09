-- 0074_take_rate_raise_fee · reverse
drop table if exists capital_raises;
delete from invoices where kind = 'raise';
alter table invoices drop constraint invoices_kind_check;
alter table invoices add constraint invoices_kind_check check (kind in ('work', 'fee'));
alter table holds drop column if exists fee_held_minor;
