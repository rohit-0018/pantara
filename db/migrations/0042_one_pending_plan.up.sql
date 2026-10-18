-- 0042_one_pending_plan · 27 M-8: a company has at most one plan change waiting for its payment. Two Subscribe presses at once made two
-- pending subscriptions with two bank references; the operator activated both and one paid month was lost. premium.subscribe takes a lock
-- and hands back the waiting one; this is the backstop. Older duplicates are withdrawn, the newest kept.
update subscriptions s set state = 'cancelled', cancelled_at = now()
where s.state = 'pending' and exists (select 1 from subscriptions n where n.company_id = s.company_id and n.state = 'pending' and (n.created_at, n.id) > (s.created_at, s.id));
create unique index subscriptions_one_pending_idx on subscriptions (company_id) where state = 'pending';
