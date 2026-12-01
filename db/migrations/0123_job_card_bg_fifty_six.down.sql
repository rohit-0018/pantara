-- back to forty: a card wearing 41-56 goes back to the default look
update jobs set card_bg = null where card_bg > 40;
alter table jobs drop constraint jobs_card_bg_check;
alter table jobs add constraint jobs_card_bg_check check (card_bg between 1 and 40);
