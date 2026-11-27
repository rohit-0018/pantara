-- 0096_job_card_bg_forty · room for more card pictures (user 2026-11-27: six more moving pictures and three more photos, after seven came out):
-- a card's picture is a number from 1 to 40 (jobs/ui/card-bg). Nothing is rewritten: a number keeps naming whatever CARD_BGS names it.
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 40);
