-- back to twenty: a card wearing 21-40 goes back to the default look
update jobs set card_bg = null where card_bg > 20;
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 20);
