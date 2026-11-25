delete from identity_checks where kind in ('raiser', 'raise_closed');
drop index if exists identity_checks_lapsing;
alter table identity_checks drop constraint identity_checks_min_investment;
alter table identity_checks drop constraint identity_checks_capital_only;
alter table identity_checks drop column reminded_at, drop column expires_at, drop column min_investment_currency, drop column min_investment_minor,
  drop column statement_at, drop column basis, drop column country, drop column region;
alter table identity_checks drop constraint identity_checks_kind_check;
alter table identity_checks add constraint identity_checks_kind_check check (kind in ('person', 'entity', 'investor'));
