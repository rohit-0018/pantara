-- 0025_hand_on_consent · reverse of 0025_hand_on_consent.up.sql (a hand-on still waiting on its receiver is withdrawn; a declined one reads as refused)
update hand_ons set state = 'withdrawn' where state = 'poster_agreed';
update hand_ons set state = 'refused' where state = 'declined';
alter table hand_ons drop column if exists answered_at;
alter table hand_ons drop column if exists answered_by;
alter table hand_ons drop constraint if exists hand_ons_state_check;
alter table hand_ons add constraint hand_ons_state_check check (state in ('proposed', 'agreed', 'refused', 'withdrawn'));
