-- A person an operator has stopped from signing in, with the reason they are told (status report 2026-12-11, B11: somebody on no company
-- could not be reviewed or managed at all). Apart from `state`, so an account that is closing keeps closing.
alter table persons add column suspended_at timestamptz;
alter table persons add column suspended_reason text;
alter table persons add constraint persons_suspended_says_why check (suspended_at is null or suspended_reason is not null);
