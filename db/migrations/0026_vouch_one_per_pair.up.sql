-- 0026_vouch_one_per_pair · a vouch is one fact about a working relationship, stated by both companies (SPEC §Vouches L115, L136
-- "one vouch per pair"), so the pair is unordered: once A→B is live, B→A cannot be offered alongside it (gap P1-5). A pair that already
-- holds a live vouch in both directions keeps the earliest; the later one ends as withdrawn so the index can hold.
update vouches v set state = 'withdrawn', ended_at = coalesce(v.ended_at, now())
  where v.state in ('offered', 'ignored', 'confirmed')
    and exists (select 1 from vouches w where w.id <> v.id and w.state in ('offered', 'ignored', 'confirmed')
      and least(w.from_company_id, w.to_company_id) = least(v.from_company_id, v.to_company_id)
      and greatest(w.from_company_id, w.to_company_id) = greatest(v.from_company_id, v.to_company_id)
      and (w.offered_at, w.id) < (v.offered_at, v.id));
update requests r set state = 'expired' where r.subject_type = 'vouch' and r.state = 'open' and exists (select 1 from vouches v where v.id = r.subject_id and v.state = 'withdrawn');
drop index if exists vouches_pair_live_idx;
create unique index vouches_pair_live_idx on vouches (least(from_company_id, to_company_id), greatest(from_company_id, to_company_id)) where state in ('offered', 'ignored', 'confirmed');
