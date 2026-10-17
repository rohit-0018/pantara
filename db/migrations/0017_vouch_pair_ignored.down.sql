-- 0017_vouch_pair_ignored · reverse of 0017_vouch_pair_ignored.up.sql (the ignored rows it ended stay withdrawn)
drop index if exists vouches_pair_live_idx;
create unique index vouches_pair_live_idx on vouches (from_company_id, to_company_id) where state in ('offered', 'confirmed');
