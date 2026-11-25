-- 0090_capital_entry · entry to the Capital tab by its own check, raisers and investors apart (client call 2026-11-24, 57:16: "when you
-- raise you pass through a different system"; Pantara-Capital-Tab.pdf "Who can enter"). A raiser check is new; an investor check now says on
-- what it rests: region (US, UK, EU), country, basis, the date of the signed statement, the minimum investment for the US route, and when it
-- lapses (a UK statement is renewed every 12 months). Rows from before 0090 keep their pass; the company that passed the investor check,
-- which until now also posted raises, gets a passed raiser check carried over so nobody loses what they had. A `raise_closed` check is a
-- raiser's proof of a closed raise (a US Form D filing, a UK SH01 return of allotment): passed, it earns the accredited raiser badge.
alter table identity_checks drop constraint identity_checks_kind_check;
alter table identity_checks add constraint identity_checks_kind_check check (kind in ('person', 'entity', 'investor', 'raiser', 'raise_closed'));
alter table identity_checks
  add column region text check (region in ('US', 'UK', 'EU')),
  add column country char(2) check (country ~ '^[A-Z]{2}$'),
  add column basis text check (basis in ('us_verified', 'us_min_investment', 'uk_hnw', 'uk_sophisticated', 'eu_national', 'raiser')),
  add column statement_at date,
  add column min_investment_minor bigint check (min_investment_minor > 0),
  add column min_investment_currency char(3),
  add column expires_at timestamptz,
  add column reminded_at timestamptz;
alter table identity_checks add constraint identity_checks_capital_only check (
  kind in ('investor', 'raiser') or (region is null and country is null and basis is null and statement_at is null and min_investment_minor is null and expires_at is null));
alter table identity_checks add constraint identity_checks_min_investment check ((min_investment_minor is null) = (min_investment_currency is null));
create index identity_checks_lapsing on identity_checks (expires_at) where state = 'passed' and expires_at is not null;

insert into identity_checks (id, person_id, company_id, kind, provider, state, checked_by, checked_at, notes, basis)
select encode(set_bit(set_bit(overlay(uuid_send(gen_random_uuid()) placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3) from 1 for 6), 52, 1), 53, 1), 'hex')::uuid, null, i.company_id, 'raiser', i.provider, 'passed', i.checked_by, i.checked_at,
  'Carried over from the investor check, which counted as the raiser check before 0090.', 'raiser'
from identity_checks i
where i.kind = 'investor' and i.state = 'passed' and i.company_id is not null
  and not exists (select 1 from identity_checks r where r.kind = 'raiser' and r.company_id = i.company_id and r.state in ('started', 'passed'));
