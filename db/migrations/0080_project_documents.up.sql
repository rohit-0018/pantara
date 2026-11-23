-- 0080_project_documents · client call 2026-11-07 (16:18, 16:50): "the ability to attach documents" to a project, so an existing business
-- gives the Studio its context. The file is kept sealed in files (kind project_document), readable by the project's own company only; the
-- facts read from it once (a text file as it is, a PDF by the model, 5 credits) are what the project's conversation reads every turn.
create table project_documents (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  file_id uuid not null references files(id),
  name text not null,
  kind text not null check (kind in ('pdf', 'text')),
  added_by_person_id uuid null references persons(id) on delete set null,
  state text not null default 'reading' check (state in ('reading', 'read', 'unread')),
  digest text null,
  says text null,
  credits int not null default 0,
  created_at timestamptz not null default now()
);
create index project_documents_project_idx on project_documents (project_id, created_at);
