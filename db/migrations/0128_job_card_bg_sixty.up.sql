-- 0128_job_card_bg_sixty · room for the four Standard animals added on 2026-12-08 (the client liked Butterfly and Turtle for carrying the
-- Pantara mark; Owl, Crab, Ladybird and Snail, jobs/ui/card-bg 57 to 60): a card's picture is a number from 1 to 60. Nothing is rewritten;
-- only the check widens.
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 60);
