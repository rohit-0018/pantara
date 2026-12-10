-- A site checked again every week (client call 2026-12-07, always-on monitoring): a row is one of the company's sites, switched on by a
-- member of it; none is off. `next_at` is when the hourly job (seo.watch) next checks it. A weekly scan is marked, so it speaks only when
-- something broke or came right since the check before it.
create table site_watches (
  company_id uuid not null references companies(id) on delete cascade,
  site text not null check (length(site) between 1 and 300),
  person_id uuid not null references persons(id),
  markets jsonb not null default '[]'::jsonb,
  next_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (company_id, site)
);
create index site_watches_next_idx on site_watches (next_at);
alter table visibility_scans add column weekly boolean not null default false;
