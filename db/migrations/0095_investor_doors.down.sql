update societies set door_kind = 'invite', door_params = '{}'::jsonb where door_kind in ('investors', 'investors_pro');
delete from door_kinds where kind in ('investors', 'investors_pro');
