-- 0017_record_vouch_fixes · reverse of 0017_record_vouch_fixes.up.sql (the ignored rows it ended stay withdrawn)
alter table licences drop column if exists confirmed_by_company_id;
drop index if exists vouches_pair_live_idx;
create unique index vouches_pair_live_idx on vouches (from_company_id, to_company_id) where state in ('offered', 'confirmed');
