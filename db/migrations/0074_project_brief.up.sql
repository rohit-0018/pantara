-- 0074_project_brief · A project carries more than a title: whether the business exists, its context, reference links and collaborators from the company's own members (client call 2026-11-07, P15).
alter table projects
  add column existing_business boolean not null default false,
  add column business_context text null,
  add column reference_links jsonb not null default '[]'::jsonb;

create table project_collaborators (
  project_id uuid not null references projects(id) on delete cascade,
  person_id uuid not null references persons(id),
  added_at timestamptz not null default now(),
  primary key (project_id, person_id)
);
