-- Checklist 25: a new business takes money from its own customers through a payment link on its own Stripe account. The selling account is
-- separate from the account job money is paid out to: Stripe charges the member its fees and the member carries its own refunds and
-- chargebacks (user 2026-12-15), so Pantara takes nothing and holds nothing.
create table selling_accounts (
  company_id uuid primary key references companies(id),
  rail_ref text not null,
  country text not null,
  ready_at timestamptz,
  created_by uuid not null references persons(id),
  created_at timestamptz not null default now()
);

create table payment_links (
  id uuid primary key,
  company_id uuid not null references companies(id),
  created_by uuid not null references persons(id),
  title text not null check (length(title) between 2 and 120),
  amount bigint not null check (amount > 0),
  currency text not null,
  stripe_ref text not null,
  url text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create index payment_links_company_idx on payment_links (company_id, created_at desc);
