-- A network scan run again every week (client status 2026-12-07, always-on monitoring "recurring checks beyond these two"): a row is a
-- company that switched it on, kept by the member who did. `next_at` is when the hourly job (network.watch) next scans it. A weekly scan
-- is marked, and the member is told only when it found something the scan before it did not.
create table network_watches (
  company_id uuid primary key references companies(id) on delete cascade,
  person_id uuid not null references persons(id),
  next_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index network_watches_next_idx on network_watches (next_at);
alter table network_scans add column weekly boolean not null default false;
