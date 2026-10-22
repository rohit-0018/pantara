-- 0053_onboarding_who · Sign-up makes the person only; company or just me comes after (Kirill 2026-10-21, stages 1 and 3).
alter table persons add column if not exists handle text null check (handle ~ '^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$');
create unique index if not exists persons_handle_key on persons (handle) where handle is not null;
alter table persons add column if not exists country text null check (char_length(country) <= 80);
alter table persons add column if not exists contract_law text null check (contract_law in ('england-wales', 'delaware', 'new-york', 'singapore', 'switzerland'));
alter table companies add column if not exists registered_in text null check (char_length(registered_in) <= 80);
alter table companies add column if not exists website text null check (char_length(website) <= 300);
alter table companies add column if not exists registration_number text null check (char_length(registration_number) <= 60);
alter table companies add column if not exists registration_pending boolean not null default false; -- "Company number: not confirmed yet" (Kirill 2026-10-21, stage 3)
-- a person asking to join a company on Pantara, or naming one not found yet (company_id null, typed_* kept so it can be linked later)
create table join_requests (
  id uuid primary key,
  person_id uuid not null references persons (id) on delete cascade,
  company_id uuid null references companies (id) on delete cascade,
  typed_name text null check (char_length(typed_name) <= 120),
  typed_website text null check (char_length(typed_website) <= 300),
  state text not null default 'open' check (state in ('open', 'accepted', 'declined', 'withdrawn')),
  role text null check (role in ('owner', 'manager', 'viewer')),
  decided_by uuid null references persons (id),
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  check (company_id is not null or typed_name is not null)
);
create unique index join_requests_one_open on join_requests (person_id, company_id) where state = 'open' and company_id is not null;
create index join_requests_company_open on join_requests (company_id) where state = 'open';
-- an operator's invite link used by a person with no company yet
alter table invite_uses alter column company_id drop not null;
