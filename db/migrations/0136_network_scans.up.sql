-- A network scan (client status 2026-12-07: "Network: scans for suppliers, partners and opportunities"): what Pantara's own rows say a
-- company could buy from, work with and take on, at the moment a member of it pressed Scan. Only ids and the reasons found are kept;
-- names, what each company shows, and whether a job is still open are read again whenever the scan is shown. The newest few are kept, so
-- the next scan can say what is new.
create table network_scans (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  person_id uuid not null references persons(id),
  findings jsonb not null default '[]'::jsonb check (jsonb_typeof(findings) = 'array'),
  read jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index network_scans_company_idx on network_scans (company_id, created_at desc);
