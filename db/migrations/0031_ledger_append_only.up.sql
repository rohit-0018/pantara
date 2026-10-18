-- 0031_ledger_append_only · design/08 "the ledger mirrors custody"; review 24 L-24, L-14. A ledger row is written once by book() and never
-- changed: a correction is a new balancing ref. Nothing in the app updates or deletes ledger_entries, so a trigger refuses both for every
-- role, as 0023 does for admin_actions. TRUNCATE (test teardown, a restore) is not a row event and is unaffected.
create or replace function ledger_entries_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'ledger entries are never edited or deleted; book a balancing ref instead' using errcode = 'insufficient_privilege', constraint = 'ledger_entries_append_only';
end $$;
create trigger ledger_entries_append_only before update or delete on ledger_entries for each row execute function ledger_entries_append_only();

-- a saved search remembers the newest posting it has announced, not the clock when it last ran: a job posted during a run is told once (L-14)
alter table saved_searches add column seen_until timestamptz null;
