-- 0067_vote_door_words · reverse: the words from 0006.
update door_kinds set description = 'Members vote; admitted when the votes for reach a threshold.' where kind = 'vote';
