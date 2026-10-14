-- 0005_network · shortlists, availability, pair access (design/05 §Directory, §Network, pairs)

create table shortlists (
  id uuid primary key,
  company_id uuid not null references companies(id),
  name text not null default 'Shortlist',
  created_at timestamptz not null default now()
);
create index shortlists_company_idx on shortlists (company_id);

create table shortlist_items (
  shortlist_id uuid not null references shortlists(id) on delete cascade,
  company_id uuid not null references companies(id),
  note text null,
  added_by uuid not null references persons(id),
  added_at timestamptz not null default now(),
  primary key (shortlist_id, company_id)
);

-- a stored flag, visible to others, not a browser setting (SPEC §The network · 7, U5)
create table availability (
  company_id uuid primary key references companies(id),
  available boolean not null default false,
  note text null,
  fields text[] null,
  until date null,
  updated_at timestamptz not null default now()
);

create table pair_access (
  company_a uuid not null references companies(id),
  company_b uuid not null references companies(id),
  opened_to text not null default 'parties' check (opened_to in ('parties', 'members', 'public')),
  opened_by uuid not null references persons(id),
  updated_at timestamptz not null default now(),
  primary key (company_a, company_b),
  check (company_a < company_b)
);
