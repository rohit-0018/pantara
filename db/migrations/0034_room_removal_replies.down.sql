-- 0034_room_removal_replies · reverse of 0034_room_removal_replies.up.sql (the demo flags set on rooms and posts stay: they were true of those rows)
drop index if exists messages_reply_to;
alter table messages drop column if exists reply_to;
alter table society_members drop column if exists removed_reason, drop column if exists removed_by, drop column if exists removed_at;
