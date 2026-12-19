create temp table unclaimed_0169 as
  select c.id, c.updated_at from claims c join vouches v on v.id = c.id
  where c.state = 'removed' and v.kind = 'recommendation' and v.claim_id is null
    and v.state not in ('confirmed', 'superseded');
update vouch_asks a set state = 'open', decided_at = null from unclaimed_0169 u where a.claim_id = u.id and a.state = 'withdrawn' and a.decided_at = u.updated_at;
update claims c set state = 'live', updated_at = c.created_at from unclaimed_0169 u where c.id = u.id;
update vouches v set kind = 'confirmation', claim_id = v.id, how_known = left('Worked with them in ' || f.name || ', ' || v.year, 300)
  from unclaimed_0169 u, fields f where v.id = u.id and f.id = v.field_id;
drop table unclaimed_0169;
