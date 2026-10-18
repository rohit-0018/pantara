-- 0034_room_removal_replies · round 25 tester T-1, T-3, T-20.
-- T-1: a runner's removal is kept on the seat: who removed the company, when and why. The door refuses a removed company until a runner
-- lets it back in (invites or re-admits it), so Remove is lasting, not a step out of a revolving door (SPEC §Societies L315).
alter table society_members add column removed_at timestamptz null, add column removed_by uuid null references persons(id), add column removed_reason text null;
-- T-3: a room post can answer another one; replies sit under the post they answer (SPEC §Societies L317). Null = a post of its own.
alter table messages add column reply_to uuid null references messages(id);
create index messages_reply_to on messages (reply_to) where reply_to is not null;
-- T-20: rooms and Wire posts made by a demo company are demonstration rows, as its jobs are (SPEC §Platform L577)
update societies s set demo = true from companies c where c.id = s.owner_company_id and c.demo and not s.demo;
update posts p set demo = true from companies c where c.id = p.company_id and c.demo and not p.demo;
