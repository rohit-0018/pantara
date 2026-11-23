-- 0082_request_to_take · Take-Rate doc §5.2: "Taking a brick is a request. The poster is notified and approves one requester." A job posted
-- from now on is taken by request: Accept writes an offer at the posted terms (counter_offers with no price and no date of its own), the
-- poster approves one on the offer board, and the others are told. A job offered to one company, a competition, and every job posted
-- before this migration keep the first-come Accept they were posted under.
alter table jobs add column approval boolean not null default false;
