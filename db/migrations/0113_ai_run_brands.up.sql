-- 0113_ai_run_brands · the brands a run was counted against, frozen as it closes (GEO spec §34: a report is a snapshot; an old shared report
-- changed when a brand was edited later, audit 2026-11-29). Observations, mentions and citations are already immutable; this was the one
-- live input. Null on runs closed before it: they read the brands as they are now, as before.
alter table ai_vis_runs add column brands jsonb null;
-- and an answer that hit a rate limit, a server error or a timeout is asked again, at most twice, after a pause (spec §39: retry with
-- backoff, never to get a better answer); attempts counts the tries, retry_at holds it back until then
alter table ai_vis_observations add column attempts smallint not null default 0, add column retry_at timestamptz null;
