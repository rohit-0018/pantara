-- 0103_ai_work_files · files attached to "Request a change" on a piece Pantara AI made (call 2026-11-26, 19:06: "Include request to change.
-- Again, we don't have the document upload"). Kept sealed as files of kind ai_change_upload with the change (the quote row becomes the
-- running version), read once more when the change is made, served to nobody (no download route), gone with the change.
create table studio_ai_work_files (
  work_id uuid not null references studio_ai_works(id) on delete cascade,
  file_id uuid not null references files(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  doc_kind text not null check (doc_kind in ('pdf', 'text', 'image')),
  media text null,
  created_at timestamptz not null default now(),
  primary key (work_id, file_id)
);

-- "How many copies should I make?" (call 2026-11-26, 17:39): a new logo is drawn as the number of directions the member picked (1 to 5;
-- null keeps three, as before).
alter table studio_ai_works add column versions smallint null check (versions between 1 and 5);
