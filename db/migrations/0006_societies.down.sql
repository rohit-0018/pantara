-- 0006_societies · reverse of 0006_societies.up.sql (schema only)
drop table if exists appeals;
drop table if exists reports;
drop table if exists topic_follows;
drop table if exists post_edits;
drop table if exists post_likes;
drop table if exists posts;
alter table conversations drop constraint if exists conversations_society_fk;
alter table jobs drop constraint if exists jobs_society_fk;
drop table if exists society_invites;
drop table if exists society_votes;
drop table if exists society_applications;
drop table if exists society_members;
drop function if exists society_members_keep_an_owner();
drop table if exists societies;
drop table if exists door_kinds;
