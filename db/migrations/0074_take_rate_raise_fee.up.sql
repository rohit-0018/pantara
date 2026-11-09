-- 0074_take_rate_raise_fee · Kirill's money docs (2026-10-26): the buyer-paid take rate and the flat raise fee.
-- holds.fee_held_minor: Pantara's fee, paid in on top of the price and held with it (Take-Rate). NULL is a hold under the old model
-- (fee_bps taken from the payee at release), which a USDC escrow hold still is.
alter table holds add column fee_held_minor bigint null check (fee_held_minor is null or fee_held_minor >= 0);
-- a raise fee is Pantara's own invoice to the raiser (Capital Tab: £1,000 a raise, House two free for life)
alter table invoices drop constraint invoices_kind_check;
alter table invoices add constraint invoices_kind_check check (kind in ('work', 'fee', 'raise'));
create table capital_raises (
  id uuid primary key,
  company_id uuid not null references companies(id),
  job_id uuid not null unique references jobs(id),
  plan_code text not null,
  fee_minor bigint not null check (fee_minor >= 0),
  currency text not null,
  free boolean not null,
  invoice_id uuid null references invoices(id),
  created_at timestamptz not null default now()
);
create index capital_raises_company_idx on capital_raises (company_id, created_at);
