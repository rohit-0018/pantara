delete from connector_prefs where app = 'x';
alter table connector_prefs drop constraint connector_prefs_app_check;
alter table connector_prefs add constraint connector_prefs_app_check check (app in ('gmail', 'telegram'));
drop table x_connections;
