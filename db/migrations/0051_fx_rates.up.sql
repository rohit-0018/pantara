-- 0051_fx_rates · a member's currency is shown beside every figure in another one (Settings, "Currency"): the day's reference rates, one
-- row a currency, per euro, as the ECB publishes them. Nothing is converted in money held or sent; this only says about what a figure is.
create table fx_rates (
  currency text primary key,
  per_eur numeric(18, 8) not null check (per_eur > 0),
  day date not null,
  fetched_at timestamptz not null default now()
);
