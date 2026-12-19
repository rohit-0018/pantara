-- 0169 · a 0165 line made from a vouch never accepted comes off, as removeClaim does, and its vouch is a recommendation again (QA 18 Dec E-TR6)
create temp table unclaimed_0169 as
  select c.id from claims c join vouches v on v.id = c.id and v.claim_id = c.id
  where v.kind = 'confirmation' and v.state not in ('confirmed', 'superseded') and v.confirmed_at is null
    and c.state = 'live' and c.updated_at = c.created_at and c.receipt_job_id is null and c.official_by is null
    and not exists (select 1 from vouches w where w.claim_id = c.id and w.id <> c.id)
    and not exists (select 1 from vouch_asks a where a.claim_id = c.id and a.state <> 'open');
update claims set state = 'removed', updated_at = now() where id in (select id from unclaimed_0169);
update vouch_asks set state = 'withdrawn', decided_at = now() where state = 'open' and claim_id in (select id from unclaimed_0169);
update vouches set kind = 'recommendation', claim_id = null, how_known = null where id in (select id from unclaimed_0169);
drop table unclaimed_0169;
