delete from connector_prefs where app = 'whatsapp';
alter table connector_prefs drop constraint connector_prefs_app_check;
alter table connector_prefs add constraint connector_prefs_app_check check (app in ('gmail', 'telegram', 'x'));
drop table whatsapp_messages;
drop table whatsapp_connections;
