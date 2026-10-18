-- 0029_room_joined_at · reverse of 0029_room_joined_at.up.sql
alter table conversation_members drop column if exists joined_at;
