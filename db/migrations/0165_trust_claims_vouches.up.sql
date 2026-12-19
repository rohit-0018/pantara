-- 0165_trust_claims_vouches · Checklist 69-71, 84-88 (design/56): every line on a card or a company page is a claim with a mark saying how
-- it is known; vouches become confirmations (of one claim, with how the voucher knows it) and recommendations (praise, at most 3 live a
-- field); a member asks a named person to confirm a line; a claim proven false by an upheld report costs everyone who vouched for it.

create table claims (
  id uuid primary key,
  company_id uuid not null references companies(id),            -- whose record the line sits on
  person_id uuid null references persons(id),                    -- a person's line (their work or social card); null: the company page
  card text not null default 'work' check (card in ('work', 'social', 'company')),
  kind text not null default 'other' check (kind in ('role', 'work', 'investment', 'education', 'licence', 'directorship', 'other')),
  line text not null check (char_length(line) between 3 and 200),
  org_name text null check (org_name is null or char_length(org_name) between 1 and 120),
  org_company_id uuid null references companies(id),
  org_domain text null check (org_domain is null or org_domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  from_year int null check (from_year is null or from_year between 1950 and 2100),
  to_year int null check (to_year is null or (to_year between 1950 and 2100 and (from_year is null or to_year >= from_year))),
  source text not null default 'said' check (source in ('said', 'imported')),
  imported_from text null check (imported_from is null or imported_from in ('linkedin', 'cv', 'website', 'other')),
  -- checked officially: a register (licence, directorship, company), a work email at the company's own domain, or proof of a closed raise
  official_by text null check (official_by is null or official_by in ('register', 'work_email', 'raise')),
  official_ref text null check (official_ref is null or char_length(official_ref) <= 200),
  official_at timestamptz null,
  official_person_id uuid null references persons(id),
  -- proven on Pantara: a job both sides confirmed
  receipt_job_id uuid null references jobs(id),
  state text not null default 'live' check (state in ('live', 'removed', 'false')),
  false_at timestamptz null,
  false_report_id uuid null references reports(id),
  created_by_person_id uuid null references persons(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((official_by is null) = (official_at is null)),
  check (state <> 'false' or false_at is not null),
  check (source = 'imported' or imported_from is null),
  -- a register can check a licence or a directorship, so only the register marks one (item 85)
  check (kind not in ('licence', 'directorship') or official_by is null or official_by = 'register')
);
create index claims_company_idx on claims (company_id, state, created_at);
create index claims_person_idx on claims (person_id, state) where person_id is not null;
create index claims_org_idx on claims (lower(org_name)) where org_name is not null and state = 'live';

-- a report can name a claim; upheld, the claim is proven false (item 87)
alter table reports drop constraint reports_kind_check;
alter table reports add constraint reports_kind_check check (kind in ('company', 'post', 'conversation', 'job', 'claim'));

alter table vouches add column kind text not null default 'recommendation' check (kind in ('confirmation', 'recommendation'));
alter table vouches add column claim_id uuid null references claims(id);
alter table vouches add column to_person_id uuid null references persons(id);
alter table vouches add column how_known text null check (how_known is null or char_length(how_known) between 3 and 300);
alter table vouches add column body text null check (body is null or char_length(body) between 3 and 600);
-- the link that makes the voucher someone who can know it: a receipt between the two, both checked at the same company, or the voucher
-- checked at the company the claim is about. Null: "a contact says", which changes no mark
alter table vouches add column link text null check (link is null or link in ('receipt', 'same_company', 'at_company'));
alter table vouches add column proven_false_at timestamptz null;
alter table vouches add column points_lost numeric(6, 2) null check (points_lost is null or points_lost >= 0);
alter table vouches alter column field_id drop not null;
alter table vouches alter column year drop not null;
create index vouches_claim_idx on vouches (claim_id, state) where claim_id is not null;
create index vouches_voucher_idx on vouches (offered_by_person_id, proven_false_at);
create index vouches_recommend_idx on vouches (to_company_id, field_id, confirmed_at) where kind = 'recommendation' and state = 'confirmed';

-- ── existing vouches. Each named a field and a year ("vouched for them in Design, 2024").
-- Where the two companies settled work together, the voucher has a confirmed link: the vouch is praise, a recommendation, live (a
-- 'superseded' one was superseded by exactly that settled work, so it comes back live as a recommendation).
update vouches v set kind = 'recommendation', link = 'receipt', state = case when v.state = 'superseded' then 'confirmed' else v.state end,
  ended_at = case when v.state = 'superseded' then null else v.ended_at end,
  confirmed_at = case when v.state in ('confirmed', 'superseded') then coalesce(v.confirmed_at, v.ended_at, v.offered_at) else v.confirmed_at end
  where v.claim_id is null and v.field_id is not null and exists (select 1 from jobs j where j.state in ('confirmed', 'paid') and not j.decided_by_operator
    and ((j.company_id = v.from_company_id and j.holder_company_id = v.to_company_id) or (j.company_id = v.to_company_id and j.holder_company_id = v.from_company_id)));
-- Elsewhere one that was accepted is the fact it implied, said by the company that received it and confirmed by the voucher with no checkable link yet: it
-- shows as "a contact says" and moves no mark. The claim takes the vouch's id, so the down migration finds it again.
insert into claims (id, company_id, card, kind, line, org_name, org_company_id, from_year, created_by_person_id, created_at, updated_at)
  select v.id, v.to_company_id, 'company', 'work', left('Worked with ' || o.name || ' in ' || f.name || ', ' || v.year, 200), left(o.name, 120), o.id, v.year,
    coalesce(v.confirmed_by_person_id, (select m.person_id from memberships m where m.company_id = v.to_company_id order by m.removed_at is not null, m.created_at limit 1)),
    v.offered_at, v.offered_at
  from vouches v join companies o on o.id = v.from_company_id join fields f on f.id = v.field_id
  where v.kind = 'recommendation' and v.link is null and v.state in ('confirmed', 'superseded');
update vouches v set kind = 'confirmation', claim_id = v.id, how_known = left('Worked with them in ' || f.name || ', ' || v.year, 300)
  from fields f where f.id = v.field_id and v.link is null and v.kind = 'recommendation' and v.state in ('confirmed', 'superseded');
-- at most 3 live recommendations a field on one record: the newest stay, the older read "Replaced"
update vouches v set state = 'superseded', ended_at = now() from (
  select id, row_number() over (partition by to_company_id, field_id order by confirmed_at desc nulls last, offered_at desc) as n
  from vouches where kind = 'recommendation' and state = 'confirmed') r
  where r.id = v.id and r.n > 3;

alter table vouches add constraint vouches_shape check ((kind = 'confirmation' and claim_id is not null and how_known is not null) or (kind = 'recommendation' and field_id is not null));
alter table vouches add constraint vouches_not_self check (to_person_id is null or to_person_id <> offered_by_person_id);
-- one per pair stays only for an offer still waiting from before (vouches.confirm / ignore answer it); confirmations have no limit (item 86)
drop index if exists vouches_pair_live_idx;
create unique index vouches_offer_pair_idx on vouches (least(from_company_id, to_company_id), greatest(from_company_id, to_company_id)) where state in ('offered', 'ignored');
-- a person confirms one claim once
create unique index vouches_confirm_once_idx on vouches (claim_id, offered_by_person_id) where kind = 'confirmation' and state = 'confirmed';

-- ── asking for a vouch (item 87): the member picks a claim and a person; the request arrives filled in; that person confirms, corrects
-- or declines. Declining is private: the asker reads a declined ask as still waiting.
create table vouch_asks (
  id uuid primary key,
  claim_id uuid not null references claims(id),
  asker_person_id uuid not null references persons(id),
  asker_company_id uuid not null references companies(id),
  to_person_id uuid not null references persons(id),
  to_company_id uuid not null references companies(id),
  note text null check (note is null or char_length(note) <= 300),
  state text not null default 'open' check (state in ('open', 'confirmed', 'corrected', 'declined', 'withdrawn', 'used')),
  how_known text null check (how_known is null or char_length(how_known) between 3 and 300),
  correction text null check (correction is null or char_length(correction) between 3 and 200),
  vouch_id uuid null references vouches(id),
  created_at timestamptz not null default now(),
  decided_at timestamptz null,
  check (to_person_id <> asker_person_id),
  check (state <> 'corrected' or (correction is not null and how_known is not null))
);
create unique index vouch_asks_open_idx on vouch_asks (claim_id, to_person_id) where state = 'open';
create index vouch_asks_to_idx on vouch_asks (to_person_id, state, created_at);
create index vouch_asks_asker_idx on vouch_asks (asker_person_id, created_at);
