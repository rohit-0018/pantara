-- 0057_week3_recounts · data fixes for the Week 3 review (2026-10-25).
-- W3-9: a root's reply_count is its live replies; deletes before the fix never lowered it.
with live as (select r.id, (select count(*) from posts c where c.parent_id = r.id and c.deleted_at is null) as n from posts r where r.parent_id is null)
update posts p set reply_count = live.n from live where p.id = live.id and p.reply_count is distinct from live.n;
-- W3-2: an offer ignored and then withdrawn before the fix left its request declined, which now reads "waiting on them" to the offerer
-- forever; it ends with the vouch, as vouches.withdraw now does.
update requests q set state = 'expired' from vouches v
  where q.subject_type = 'vouch' and q.subject_id = v.id and q.state = 'declined' and v.state = 'withdrawn';
