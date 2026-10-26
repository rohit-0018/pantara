-- 0060_society_seats · societies a company belongs to, joined or created: Free 1, Operator 7, House no limit (Pantara-Plans.pdf p3). A null cap has no limit.
update plans set caps = caps || '{"rooms": 1}'::jsonb where code = 'standard';
update plans set caps = caps || '{"rooms": 7}'::jsonb where code = 'operator';
update plans set caps = caps || '{"rooms": null}'::jsonb where code = 'house';
