-- 0060_network_plans · Week 3 close, Lane D (2026-10-26): the network by plan (Pantara-Plans.pdf p3, p4) and shortlists per member (SPEC l.234).
-- Reach: Free who you worked with, Operator one introduction out, House two. Introductions a month: Free none, Operator 10, House no limit (null).
-- Export of lists and relationships: Operator and House.
update plans set features = features || '{"reach_depth": 1, "intro_monthly": 0, "export_network": false}'::jsonb where code = 'standard';
update plans set features = features || '{"reach_depth": 2, "intro_monthly": 10, "export_network": true}'::jsonb where code = 'operator';
update plans set features = features || '{"reach_depth": 3, "intro_monthly": null, "export_network": true}'::jsonb where code = 'house';

-- "Nobody is shown a route through someone who has hidden their connections" (Plans p4): off unless the company turns it on.
alter table companies add column hide_connections boolean not null default false;

-- A shortlist belongs to one member of a company. Each company-wide list is copied to every current member of that company, so nobody
-- loses a company they could see on it; the person who added each one stays on the row.
alter table shortlists add column person_id uuid null references persons(id);
-- a company with two lists (the old act read, then inserted, so two adds at once could make a second): its items move to its earliest
-- list and the others go, or the copies below would give a member two lists and the unique index at the end would fail (review W3-close)
create temporary table shortlist_keep on commit drop as select distinct on (company_id) company_id, id from shortlists order by company_id, created_at, id;
insert into shortlist_items (shortlist_id, company_id, note, added_by, added_at)
  select k.id, i.company_id, i.note, i.added_by, i.added_at from shortlist_items i join shortlists s on s.id = i.shortlist_id join shortlist_keep k on k.company_id = s.company_id
  where s.id <> k.id on conflict (shortlist_id, company_id) do nothing;
delete from shortlists s using shortlist_keep k where s.company_id = k.company_id and s.id <> k.id;
create temporary table shortlist_moves on commit drop as
  select s.id as old_id, m.person_id, s.company_id, s.name, s.created_at,
    -- a uuidv7 (ms time, then random), as core/ids makes them
    encode(set_bit(set_bit(overlay(uuid_send(gen_random_uuid()) placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3) from 1 for 6), 52, 1), 53, 1), 'hex')::uuid as new_id
  from shortlists s join memberships m on m.company_id = s.company_id and (m.removed_at is null
    -- nobody left: the earliest owner it ever had, else its earliest member; a list nobody ever held is dropped below (review W3-close)
    or (not exists (select 1 from memberships a where a.company_id = s.company_id and a.removed_at is null)
      and m.id = (select e.id from memberships e where e.company_id = s.company_id order by e.role <> 'owner', e.created_at, e.id limit 1)))
  where s.person_id is null;
insert into shortlists (id, company_id, person_id, name, created_at) select new_id, company_id, person_id, name, created_at from shortlist_moves;
insert into shortlist_items (shortlist_id, company_id, note, added_by, added_at)
  select mv.new_id, i.company_id, i.note, i.added_by, i.added_at from shortlist_items i join shortlist_moves mv on mv.old_id = i.shortlist_id;
delete from shortlists where person_id is null;
alter table shortlists alter column person_id set not null;
drop index shortlists_company_idx;
create unique index shortlists_member_idx on shortlists (company_id, person_id);
