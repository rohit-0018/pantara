alter table society_invites drop column if exists readmit;
alter table jobs drop column if exists handed_on_at;
alter table email_reverts drop column if exists misses;
drop table if exists password_history;
