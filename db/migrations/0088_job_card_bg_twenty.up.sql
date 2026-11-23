-- 0088_job_card_bg_twenty (0078 before the merge) · twenty card pictures (hamilton/uiexperiment, 2026-11-16, Kirill: more variety, real images and loops where
-- something happens): eight React Bits backgrounds, six looping videos and six photos (jobs/ui/card-bg, files in public/card-bg).
-- Aurora (3) and Rays (5) leave the set; their numbers now name Ocean (a video) and Dune (a photo), so a card that wore them wears those.
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 20);
