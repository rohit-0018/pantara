-- 0116_raise_documents · a raise's documents (Capital Tab: "full view: documents, Q&A, messages"; "document completeness on the card"):
-- the pitch deck, the financials and the cap table, one of each, and any other the raiser adds. A file is served to the raiser and to
-- checked investors whose plan reads that raise, never to anyone else (core/files fileForViewer, kind raise_document). Audit 2026-11-29.
create table raise_documents (
  id uuid primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  kind text not null check (kind in ('pitch', 'financials', 'cap_table', 'other')),
  file_id uuid not null references files(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  added_by uuid not null references persons(id),
  created_at timestamptz not null default now()
);
create unique index raise_documents_one_each on raise_documents (job_id, kind) where kind <> 'other';
create index raise_documents_job on raise_documents (job_id);
