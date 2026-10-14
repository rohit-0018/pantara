-- 0009_room_leave · a conversation member who left (or was removed, or handed the job on) keeps no access.
-- `archived` is the member's own filing choice; `left_at` is the end of membership, and the two must not be conflated.
alter table conversation_members add column left_at timestamptz;
-- existing rows: a society member who left is no longer in the room; a previous job holder is no longer in the job room
update conversation_members cm set left_at = sm.left_at from societies s join society_members sm on sm.society_id = s.id
  where s.conversation_id = cm.conversation_id and sm.company_id = cm.company_id and sm.left_at is not null and cm.left_at is null;
update conversation_members cm set left_at = now() from conversations c join jobs j on j.id = c.job_id
  where c.id = cm.conversation_id and c.kind = 'job' and cm.company_id <> j.company_id and cm.company_id <> j.holder_company_id and cm.left_at is null;
