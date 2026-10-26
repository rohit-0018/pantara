-- 0060_society_seats · reverse: the rooms caps before (2 / 10 / 100 rooms run)
update plans set caps = caps || '{"rooms": 2}'::jsonb where code = 'standard';
update plans set caps = caps || '{"rooms": 10}'::jsonb where code = 'operator';
update plans set caps = caps || '{"rooms": 100}'::jsonb where code = 'house';
