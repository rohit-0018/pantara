-- 0099_thread_files · files a member attached in a Studio conversation stay with it (design/31 G4), as in Claude: every later turn can read
-- them again and every code run has them. Stored sealed as files of kind studio_upload, served to nobody (no download route), so no other
-- member can open one; gone with the conversation.
create table assistant_thread_files (
  thread_id uuid not null references assistant_threads(id) on delete cascade,
  file_id uuid not null references files(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  doc_kind text not null check (doc_kind in ('pdf', 'text', 'image')),
  media text null,
  created_at timestamptz not null default now(),
  primary key (thread_id, file_id)
);
create index assistant_thread_files_thread on assistant_thread_files (thread_id, created_at);
