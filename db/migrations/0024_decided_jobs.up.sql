-- 0024_decided_jobs · a job whose dispute an operator decided (design/08 §Disputes) reaches "confirmed"/"paid" (release, split) or
-- "handed_back" (refund) without the poster counter-signing it. Readers that credit a company for delivered work (score, record wall,
-- prices, Race, directory, societies, assistant) must not count it; readers that describe the relationship or the money still show it.
-- A plain flag rather than a closed_by text: every crediting reader needs one cheap yes/no filter, and "closed by both" is already what
-- the state says when this is false.
alter table jobs add column decided_by_operator boolean not null default false;
-- jobs already decided by an operator: every job with a dispute.decided event
update jobs set decided_by_operator = true where id in (select subject_id from events where name = 'dispute.decided' and subject_type = 'job');
-- a refund decision used to write the operator's reason where everyone reads it; keep the reason in holds.decision_reason and the event only
update jobs set withdrawn_reason = 'Closed by an operator''s decision on a dispute.' where decided_by_operator and withdrawn_reason like 'Dispute decided:%';
