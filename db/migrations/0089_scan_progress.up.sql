-- 0089_scan_progress · a visibility scan says which step it is on (client call 2026-11-24, 32:30: the bar sat at 4% and jumped to done, never
-- A to B to C to D). step 0 is queued, 1 reading the pages, 2 what engines see, 3 what AI assistants read, 4 scoring each market; started_at
-- is when a runner claimed it, so a scan left running by a runner that died can be claimed again.
alter table visibility_scans add column step smallint not null default 0 check (step between 0 and 4);
alter table visibility_scans add column started_at timestamptz;
