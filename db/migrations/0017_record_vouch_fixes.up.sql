-- 0017_record_vouch_fixes · an ignored offer still reads as waiting to its maker (SPEC §Vouches · 4), so it holds the pair's one live slot
-- like an open offer (§Vouches · 7, U4). A pair that already has an ignored offer and a later live one (made before this rule) keeps the
-- live one; the older ignored one ends as withdrawn so the index can hold.
update vouches v set state = 'withdrawn', ended_at = coalesce(v.ended_at, now())
  where v.state = 'ignored'
    and (exists (select 1 from vouches w where w.from_company_id = v.from_company_id and w.to_company_id = v.to_company_id and w.state in ('offered', 'confirmed'))
      or exists (select 1 from vouches w where w.from_company_id = v.from_company_id and w.to_company_id = v.to_company_id and w.state = 'ignored' and w.offered_at > v.offered_at));
drop index if exists vouches_pair_live_idx;
create unique index vouches_pair_live_idx on vouches (from_company_id, to_company_id) where state in ('offered', 'ignored', 'confirmed');

-- A confirmed licence names the confirmer and the company they confirmed for (SPEC §A company record · 6). A person can sit on several
-- companies, so the one they acted as is kept at the moment of confirming; older rows fall back to the person's first company on read.
alter table licences add column confirmed_by_company_id uuid null references companies(id);
