-- 0049_onboarded · when a person finished (or skipped) the few questions after joining (client call 2026-10-19, items 16 and 24).
-- Everyone already here is counted as done: the questions are for people who join from now on.
alter table persons add column onboarded_at timestamptz null;
update persons set onboarded_at = now();
