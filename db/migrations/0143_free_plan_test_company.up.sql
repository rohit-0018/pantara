-- A company kept on Free while testing is open (OPEN_ACCESS), so the Free limits can be checked on the live site (user 2026-12-14:
-- jobs past the plan's limit are locked). It is owned by the person who owns "Harbor Mint Labs", the poster's test company, who switches
-- to it from the company menu; nothing happens where that company does not exist (a fresh or local database).
insert into companies (id, handle, name, kind, plan)
select gen_random_uuid(), 'freeplantest-qa', 'Free Plan Test', 'company', 'standard'
where exists (select 1 from companies where name = 'Harbor Mint Labs')
  and not exists (select 1 from companies where handle = 'freeplantest-qa');

insert into memberships (id, person_id, company_id, role, created_by)
select gen_random_uuid(), m.person_id, f.id, 'owner', m.person_id
from companies f
cross join lateral (
  select m.person_id from memberships m join companies c on c.id = m.company_id
  where c.name = 'Harbor Mint Labs' and m.role = 'owner' and m.removed_at is null
  order by m.created_at limit 1
) m
where f.handle = 'freeplantest-qa'
  and not exists (select 1 from memberships x where x.company_id = f.id and x.person_id = m.person_id);

-- premium.openAccess leaves the companies listed here on the plan they are on (core/plans.ts openAccess)
insert into settings_kv (scope, key, value)
select 'ops', 'open_access_skip', jsonb_build_array(id::text) from companies where handle = 'freeplantest-qa'
on conflict (scope, key) do update set value = excluded.value, updated_at = now();
