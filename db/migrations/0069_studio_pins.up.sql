-- A person's pinned conversations, projects and held jobs in the Studio sidebar (design/29 §Sidebar sections)
create table studio_pins (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  kind text not null check (kind in ('thread', 'project', 'job')),
  ref_id uuid not null,
  pinned_at timestamptz not null default now(),
  unique (person_id, company_id, kind, ref_id)
);
