-- 0014_message_delivered_at · reverse of 0014_message_delivered_at.up.sql
alter table messages drop column if exists delivered_at;
