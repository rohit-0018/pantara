-- 0020_talk_decisions · an invitation answered is a decision with a who and a when (SPEC §Messages · 4: "accept or decline it, with the
-- decision written"). A society invitation can now be declined, not only used or withdrawn, so it stops waiting on the company forever.
alter table job_invitations add column decided_by uuid null references persons(id);
alter table job_invitations add column decided_at timestamptz null;
alter table society_invites add column decided_by uuid null references persons(id);
alter table society_invites add column decided_at timestamptz null;
alter table society_invites drop constraint if exists society_invites_state_check;
alter table society_invites add constraint society_invites_state_check check (state in ('sent', 'used', 'withdrawn', 'declined'));
