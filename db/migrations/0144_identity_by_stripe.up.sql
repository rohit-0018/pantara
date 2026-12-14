-- Checklist 16-17 (2026-12-14): Stripe checks identity; a person at Pantara steps in only when Stripe cannot decide.
-- needs_review: a Stripe check Stripe could not decide, waiting for an operator (it stays started until then).
alter table identity_checks add column needs_review boolean not null default false;

-- A payee who finished Stripe's sign-up to get paid was checked by Stripe there: that is their identity check (item 16.1).
-- The person is whoever opened the account (the actor on payout_destination.added). Once per person, only when none passed.
insert into identity_checks (id, person_id, company_id, kind, provider, state, checked_by, checked_at, notes)
select distinct on (e.actor_person_id) gen_random_uuid(), e.actor_person_id, d.company_id, 'person', 'stripe', 'passed', 'stripe', d.verified_at,
  'Stripe checked who they are when they signed up to get paid.'
from payout_destinations d
join events e on e.name = 'payout_destination.added' and e.data->>'destinationId' = d.id::text and e.actor_person_id is not null
where d.rail = 'stripe' and d.verified_at is not null and d.removed_at is null
  and not exists (select 1 from identity_checks c where c.kind = 'person' and c.state = 'passed' and c.person_id = e.actor_person_id)
order by e.actor_person_id, d.verified_at;
