-- 0030_outbox_claim · reverse of 0030_outbox_claim.up.sql (a row caught mid-send goes back to queued)
drop index if exists jobs_queue_hold_idx;
drop index if exists notifications_undigested_idx;
drop index if exists mail_outbox_due_idx;
update mail_outbox set state = 'queued' where state = 'sending';
alter table mail_outbox drop constraint mail_outbox_state_check;
alter table mail_outbox add constraint mail_outbox_state_check check (state in ('queued','sent','failed'));
alter table mail_outbox drop column locked_at;
alter table mail_outbox drop column next_attempt_at;
