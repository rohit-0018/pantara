-- 0086_job_card_bg (0076 before the 2026-11-23 merge with upstream) · the Market as a feed (hamilton/uiexperiment): a job's card can wear one of five background pictures the poster
-- picks when posting (1 Aurora, 2 Horizon, 3 Dunes, 4 Orbit, 5 Prism); null wears its field's own colours.
alter table jobs add column card_bg smallint check (card_bg between 1 and 5);
