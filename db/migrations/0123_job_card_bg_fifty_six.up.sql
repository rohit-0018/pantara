-- 0123_job_card_bg_fifty_six · room for the sixteen card pictures added on 2026-11-30 (Kirill through the user: four GIFs, six videos, six
-- photos, jobs/ui/card-bg 41 to 56): a card's picture is a number from 1 to 56. Nothing is rewritten; only the check widens.
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 56);
