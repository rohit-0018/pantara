-- 0019_accounts_close_place_invites · reverse of 0019_accounts_close_place_invites.up.sql
alter table member_invites drop column if exists claimed_by;
alter table sessions drop column if exists network;
-- a closed company has no place in the older states; 'removed' hides it the same way
update companies set state = 'removed' where state = 'closed';
alter table companies drop constraint if exists companies_state_check;
alter table companies add constraint companies_state_check check (state in ('active','restricted','suspended','removed'));
