-- 0045_login_links · "Continue with Google / Microsoft / LinkedIn" (design/07 §Sign-in with a provider, ADR in 14-decisions).
-- One row per provider account that signs a person in. `subject` is the provider's own stable id for the account (the id token's `sub`),
-- never the address: an address can change hands at the provider, the subject cannot. A person has at most one account per provider.
create table login_links (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  provider text not null check (provider in ('google','microsoft','linkedin')),
  subject text not null check (length(subject) between 1 and 255),
  email citext null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz null,
  unique (provider, subject),
  unique (person_id, provider)
);
create index login_links_person_idx on login_links (person_id);
