-- 0009_room_leave · reverse of 0009_room_leave.up.sql
alter table conversation_members drop column if exists left_at;
