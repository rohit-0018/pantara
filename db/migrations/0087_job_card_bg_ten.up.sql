-- 0087_job_card_bg_ten (0077 before the merge) · a job's card wears one of ten moving pictures (hamilton/uiexperiment, 2026-11-15): React Bits backgrounds, each in
-- a colour of its own (1 Particles, 2 Silk, 3 Aurora, 4 Threads, 5 Rays, 6 Terrain, 7 Lightfall, 8 Fibres, 9 Ribbons, 10 Chrome; jobs/ui/card-bg);
-- null is the default: the field's colours, still. The numbers 1–5 keep their rows: a card that picked one before now moves.
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 10);
