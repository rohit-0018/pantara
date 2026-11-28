-- 0105_ai_work_share · a piece Pantara AI made, shared by a link only when the company says so (owner 2026-11-28: "a shareable link for
-- any type of result… only those public which the user explicitly tells you to show; if not, only me. Like Claude's artifacts"). Private
-- by default: share_id is null. Shared: a random id in /p/<company handle>/<share_id>; stopping clears it, so the old link dies and a new
-- share makes a new one.
alter table studio_ai_works add column share_id text null unique check (share_id ~ '^[A-Za-z0-9]{12}$'), add column shared_at timestamptz null;
