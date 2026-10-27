-- 0060_network_plans · reverse: one shortlist per company again (the earliest member's list keeps the union of all), no hide flag,
-- and the plans' earlier reach (Standard 2, Operator and House 3) without the introduction allowance or the export key.
with keep as (select distinct on (company_id) company_id, id from shortlists order by company_id, created_at, id)
insert into shortlist_items (shortlist_id, company_id, note, added_by, added_at)
  select k.id, i.company_id, i.note, i.added_by, i.added_at from shortlist_items i join shortlists s on s.id = i.shortlist_id join keep k on k.company_id = s.company_id
  where i.shortlist_id <> k.id on conflict do nothing;
delete from shortlists s where s.id <> (select k.id from shortlists k where k.company_id = s.company_id order by k.created_at, k.id limit 1);
drop index shortlists_member_idx;
alter table shortlists drop column person_id;
create index shortlists_company_idx on shortlists (company_id);
alter table companies drop column hide_connections;
update plans set features = (features - 'intro_monthly' - 'export_network') || '{"reach_depth": 2}'::jsonb where code = 'standard';
update plans set features = (features - 'intro_monthly' - 'export_network') || '{"reach_depth": 3}'::jsonb where code in ('operator', 'house');
