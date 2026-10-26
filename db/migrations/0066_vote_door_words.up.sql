-- 0066_vote_door_words · Week 3 close QA (2026-10-26): the vote door's words read as English.
update door_kinds set description = 'Members vote; admitted when votes for it reach the threshold.' where kind = 'vote';
