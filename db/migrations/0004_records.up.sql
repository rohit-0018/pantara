-- 0004_records · the company record: documents, licences, field visibility, sections, pins, views, credentials; vouches (design/05 §Records, §Vouches)

alter table companies add column headline text null;
alter table companies add column summary text null;
alter table companies add column score_audience text not null default 'public' check (score_audience in ('public', 'members', 'counterparties'));

create table documents (
  id uuid primary key,
  company_id uuid not null references companies(id),
  kind text not null check (kind in ('licence', 'certificate', 'insurance', 'other')),
  file_id uuid not null references files(id),
  title text not null,
  issued_by text null,
  valid_until date null,
  created_at timestamptz not null default now(),
  demo boolean not null default false
);
create index documents_company_idx on documents (company_id, created_at desc);

create table licences (
  id uuid primary key,
  company_id uuid not null references companies(id),
  kind text not null,
  number text not null,
  document_id uuid null references documents(id),
  confirmed_by_person_id uuid null references persons(id),
  confirmed_at timestamptz null,
  created_at timestamptz not null default now(),
  check (confirmed_by_person_id is null or confirmed_at is not null)
);
create index licences_company_idx on licences (company_id);
-- SPEC §A company record · 6, U2: a licence cannot be confirmed by the member it belongs to; the database says so.
create or replace function licences_not_self_confirmed() returns trigger language plpgsql as $$
begin
  if new.confirmed_by_person_id is not null and exists (
    select 1 from memberships m where m.person_id = new.confirmed_by_person_id and m.company_id = new.company_id and m.removed_at is null
  ) then
    raise exception 'a licence cannot be confirmed by a member of the company it belongs to' using errcode = 'check_violation', constraint = 'licences_self_confirm';
  end if;
  return new;
end $$;
create trigger licences_self_confirm before insert or update on licences for each row execute function licences_not_self_confirmed();

create table record_visibility (
  company_id uuid not null references companies(id),
  field text not null,
  audience text not null check (audience in ('public', 'members', 'counterparties', 'nobody')),
  primary key (company_id, field)
);

create table record_sections (
  company_id uuid not null references companies(id),
  section text not null,
  position int not null default 0,
  shown boolean not null default true,
  primary key (company_id, section)
);

create table record_pins (
  company_id uuid not null references companies(id),
  job_id uuid not null references jobs(id),
  position int not null default 0,
  primary key (company_id, job_id)
);

create table record_hidden_jobs (
  company_id uuid not null references companies(id),
  job_id uuid not null references jobs(id),
  primary key (company_id, job_id)
);

-- nothing identifying: a kind of viewer and a country, never a person or an address (SPEC §How a record looks · U5)
create table record_views (
  id bigserial primary key,
  company_id uuid not null references companies(id),
  at timestamptz not null default now(),
  country text null,
  viewer_kind text not null check (viewer_kind in ('public', 'member', 'counterparty', 'self', 'operator'))
);
create index record_views_company_idx on record_views (company_id, at desc);

create table record_view_opt (
  company_id uuid primary key references companies(id),
  show_viewers boolean not null default false
);

create table credentials (
  id uuid primary key,
  company_id uuid not null references companies(id),
  token text not null unique,
  fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz null,
  revoked_at timestamptz null
);

-- ───────────────────────────── vouches (SPEC §Vouches U1–U6) ─────────────────────────────
create table vouches (
  id uuid primary key,
  from_company_id uuid not null references companies(id),
  to_company_id uuid not null references companies(id),
  field_id text not null references fields(id),
  year int not null,
  state text not null default 'offered' check (state in ('offered', 'confirmed', 'ignored', 'withdrawn', 'superseded')),
  offered_by_person_id uuid not null references persons(id),
  offered_at timestamptz not null default now(),
  confirmed_at timestamptz null,
  confirmed_by_person_id uuid null references persons(id),
  ended_at timestamptz null,
  created_at timestamptz not null default now(),
  check (from_company_id <> to_company_id)
);
-- one vouch per ordered pair that is still alive (offered or confirmed)
create unique index vouches_pair_live_idx on vouches (from_company_id, to_company_id) where state in ('offered', 'confirmed');
create index vouches_to_idx on vouches (to_company_id, state);
create or replace function vouches_confirmer_rule() returns trigger language plpgsql as $$
begin
  if new.confirmed_by_person_id is not null then
    if not exists (select 1 from memberships m where m.person_id = new.confirmed_by_person_id and m.company_id = new.to_company_id and m.removed_at is null)
       or exists (select 1 from memberships m where m.person_id = new.confirmed_by_person_id and m.company_id = new.from_company_id and m.removed_at is null) then
      raise exception 'a vouch is confirmed by the receiving company, never by the offerer' using errcode = 'check_violation', constraint = 'vouches_confirmer';
    end if;
  end if;
  return new;
end $$;
create trigger vouches_confirmer before insert or update on vouches for each row execute function vouches_confirmer_rule();
