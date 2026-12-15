-- Checklist item 14.2-14.4 (2026-12-15): money paid in on top of a job's hold once it is held. A price both sides raised after the money
-- was held (`rise`, paid in before the work is handed in) or a bonus the payer adds (`bonus`, also after hand-in). Each is its own payment,
-- with Pantara's fee on it worked out on the new total, and follows the hold: sent to the worker when the hold is released in full, sent
-- back when it is not. A price cut is not a row here: it comes off the hold (and its rises) at once (`cut_ref`).
create table hold_extras (
  id uuid primary key,
  hold_id uuid not null references holds(id),
  job_id uuid not null references jobs(id),
  kind text not null check (kind in ('rise', 'bonus')),
  change_id uuid null references job_changes(id),
  price_minor bigint not null check (price_minor >= 0),
  fee_minor bigint not null check (fee_minor >= 0),
  amount bigint not null check (amount = price_minor + fee_minor),
  currency text not null,
  rail text not null,
  rail_ref text null,
  note text null check (note is null or length(note) <= 500),
  state text not null default 'pending' check (state in ('pending', 'held', 'released', 'refunded', 'cancelled')),
  held_at timestamptz null,
  settled_at timestamptz null,
  -- the rail's reference once the money left: the transfer to the worker, or the refund to the payer
  settle_ref text null,
  why text null,
  created_by uuid not null references persons(id),
  created_at timestamptz not null default now(),
  check (kind = 'bonus' or change_id is not null)
);
create index hold_extras_hold on hold_extras (hold_id, state);
create index hold_extras_job on hold_extras (job_id, created_at);
create index hold_extras_ref on hold_extras (rail_ref) where rail_ref is not null;
-- one payment waits at a time per job: a second rise replaces the first, a second bonus waits for the first
create unique index hold_extras_one_waiting on hold_extras (job_id, kind) where state = 'pending';
