-- 0048_check_documents · documents for an identity, company or investor check (client call 2026-10-19, items 21–22). The file is stored
-- sealed (AES-256-GCM under a key derived from APP_KEY; files.sealed), served only to the person who attached it and to Pantara's
-- reviewers, and removed with the account. A check takes documents only while it is under review.
alter table files add column sealed boolean not null default false;
create table check_documents (
  id uuid primary key,
  check_id uuid not null references identity_checks(id) on delete cascade,
  file_id uuid not null references files(id) on delete cascade,
  label text not null check (length(label) between 1 and 80),
  added_by uuid not null references persons(id),
  created_at timestamptz not null default now()
);
create index check_documents_check_idx on check_documents (check_id);
