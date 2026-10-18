-- 0029_room_joined_at · a company that joins a job room on a hand-on reads it only from that moment (24 E-4). Null = since the room opened.
alter table conversation_members add column joined_at timestamptz null;
-- rooms already handed on: the receiver reads from the latest hand-on that brought it in
update conversation_members cm set joined_at = x.at from (
  select c.id as conversation_id, h.to_company_id, max(coalesce(h.answered_at, h.decided_at, h.created_at)) as at
  from hand_ons h join conversations c on c.job_id = h.job_id and c.kind = 'job' where h.state = 'agreed' group by c.id, h.to_company_id
) x where cm.conversation_id = x.conversation_id and cm.company_id = x.to_company_id;
