-- 0026_vouch_one_per_pair · reverse of 0026_vouch_one_per_pair.up.sql (the later duplicates it ended stay withdrawn)
drop index if exists vouches_pair_live_idx;
create unique index vouches_pair_live_idx on vouches (from_company_id, to_company_id) where state in ('offered', 'ignored', 'confirmed');
