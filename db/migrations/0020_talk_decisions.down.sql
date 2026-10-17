-- 0020_talk_decisions · reverse of 0020_talk_decisions.up.sql (a declined society invitation ends as withdrawn)
update society_invites set state = 'withdrawn' where state = 'declined';
alter table society_invites drop constraint if exists society_invites_state_check;
alter table society_invites add constraint society_invites_state_check check (state in ('sent', 'used', 'withdrawn'));
alter table society_invites drop column if exists decided_at;
alter table society_invites drop column if exists decided_by;
alter table job_invitations drop column if exists decided_at;
alter table job_invitations drop column if exists decided_by;
