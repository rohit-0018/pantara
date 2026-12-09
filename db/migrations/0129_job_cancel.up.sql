-- A taken job cancelled before delivery (Take-Rate §5.9): by the poster alone, or by both sides agreeing. The job ends as withdrawn; who
-- cancelled says how the fee is kept (poster alone: half to the worker; both: all kept). cancel_asked_by is the side that asked to cancel
-- together and waits for the other.
alter table jobs add column cancelled_by text check (cancelled_by in ('poster', 'both'));
alter table jobs add column cancel_asked_by uuid references companies(id);
alter table jobs add column cancel_asked_at timestamptz;
