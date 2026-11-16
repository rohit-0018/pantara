-- back to ten: a card wearing 11–20 goes back to the default look
update jobs set card_bg = null where card_bg > 10;
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 10);
