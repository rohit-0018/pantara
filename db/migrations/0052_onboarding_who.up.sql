-- 0052_onboarding_who · stage 1/3 onboarding: person handle, jurisdiction/contract law, company registration and join requests
alter table persons add column if not exists handle citext null unique;
alter table persons add column if not exists country text null;
alter table persons add column if not exists contract_law text null;
alter table persons add column if not exists cv_file_id uuid null references files(id);
alter table persons add column if not exists cv_public boolean not null default false;

alter table companies add column if not exists registered_in text null;
alter table companies add column if not exists website text null;
alter table companies add column if not exists registration_number text null;

alter table invite_uses alter column company_id drop not null;

create table if not exists join_requests (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid null references companies(id) on delete cascade,
  company_name text null,
  company_website text null,
  role text not null default 'viewer' check (role in ('owner','manager','viewer')),
  state text not null default 'pending' check (state in ('pending','accepted','declined','withdrawn')),
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (person_id, company_id)
);

create trigger join_requests_updated before update on join_requests for each row execute function set_updated_at();
