-- 0030_outbox_claim · background work that is claimed before it runs and retried with backoff (design/24-gaps/reliability L-5, L-6,
-- L-8, L-22). A sender claims mail rows as 'sending' (locked_at is its lease; a lease older than 10 minutes goes back in the queue), and
-- a transient failure waits next_attempt_at (1 m, 5 m, 30 m, 2 h, 12 h) instead of using up all five attempts in seconds.
alter table mail_outbox add column next_attempt_at timestamptz not null default now();
alter table mail_outbox add column locked_at timestamptz null;
alter table mail_outbox drop constraint mail_outbox_state_check;
alter table mail_outbox add constraint mail_outbox_state_check check (state in ('queued','sending','sent','failed'));
create index mail_outbox_due_idx on mail_outbox (next_attempt_at, created_at) where state in ('queued','sending');
-- the digest reads only what is neither mailed nor digested (L-8)
create index notifications_undigested_idx on notifications (created_at) where emailed_at is null and digested_at is null;
-- rails.reconcile looks up a hold's release/refund rows by payload (L-22)
create index jobs_queue_hold_idx on jobs_queue (kind, (payload->>'holdId')) where payload ? 'holdId';
