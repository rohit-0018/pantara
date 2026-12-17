-- 0160_plans_in_project · Checklist 36-53: a project is a business, a plan one goal inside it (design/50-project-page.md).
-- studio_plans: a plan is one-off or repeats weekly or monthly (cadence; period_start is the period its bricks are for), says how its
-- success is measured ("40 bookings a month") and may carry its own short title and due date.
alter table studio_plans add column cadence text not null default 'once' check (cadence in ('once', 'weekly', 'monthly'));
alter table studio_plans add column period_start date null;
alter table studio_plans add column success_measure text null check (success_measure is null or length(success_measure) between 1 and 160);
alter table studio_plans add column title text null check (title is null or length(title) between 1 and 120);
alter table studio_plans add column due_on date null;
-- which plan waits on which (the arrows on the plans map); a plan never waits on itself, both are the same project's (the act checks)
create table studio_plan_waits (
  plan_id uuid not null references studio_plans(id) on delete cascade,
  waits_on uuid not null references studio_plans(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan_id, waits_on),
  check (plan_id <> waits_on)
);
create index studio_plan_waits_on_idx on studio_plan_waits (waits_on);
-- Ideas from Pantara AI (Checklist 47-48): what it noticed and the evidence, how sure, the move, its cost and expected result, the pot
-- that pays and who would do it. Written by the project's background read (projects/jobs.ts), one per key and project; decided by the
-- owner ("Do it" or "Not now").
create table project_ideas (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  key text not null check (length(key) between 1 and 80),
  noticed text not null check (length(noticed) between 1 and 300),
  evidence text not null check (length(evidence) between 1 and 400),
  evidence_href text null,
  sure text not null check (sure in ('high', 'medium', 'low')),
  move text not null check (length(move) between 1 and 200),
  row_title text not null check (length(row_title) between 1 and 120),
  field_id text not null references fields(id),
  cost_minor bigint null check (cost_minor is null or cost_minor >= 0),
  cost_credits integer null check (cost_credits is null or cost_credits >= 0),
  currency text not null default 'GBP',
  expected text not null check (length(expected) between 1 and 200),
  pot_id uuid null references project_pots(id) on delete set null,
  who text not null check (who in ('in_house', 'ai', 'people')),
  who_why text not null check (length(who_why) between 1 and 200),
  state text not null default 'open' check (state in ('open', 'done', 'waiting', 'dismissed')),
  plan_id uuid null references studio_plans(id) on delete set null,
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  unique (project_id, key)
);
create index project_ideas_open_idx on project_ideas (project_id) where state in ('open', 'waiting');
-- Business memory beyond the four founder facts (Checklist 51): facts, preferences, rules and brand, each with where it came from;
-- the owner corrects (a new value, source 'owner') or deletes (deleted_at: never read again, kept for the audit).
create table business_notes (
  id uuid primary key,
  company_id uuid not null references companies(id),
  kind text not null check (kind in ('fact', 'preference', 'rule', 'brand')),
  body text not null check (length(body) between 3 and 300),
  said text null check (said is null or length(said) <= 300),
  source text not null check (source in ('conversation', 'owner', 'plan', 'venture_brief')),
  thread_id uuid null references assistant_threads(id) on delete set null,
  person_id uuid not null references persons(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);
create index business_notes_company_idx on business_notes (company_id, kind) where deleted_at is null;
create unique index business_notes_same_idx on business_notes (company_id, lower(body)) where deleted_at is null;
-- Each existing project becomes one project with at least one plan (Checklist 36.4): a project with no plan gets an empty one to hold its
-- posted jobs' place on the plans map. Projects with several plans keep them: each was one goal.
insert into studio_plans (id, company_id, person_id, project_id, objective, state, path)
select encode(set_bit(set_bit(overlay(uuid_send(gen_random_uuid()) placing substring(int8send(floor(extract(epoch from clock_timestamp()) * 1000)::bigint) from 3) from 1 for 6), 52, 1), 53, 1), 'hex')::uuid, p.company_id, (select m.person_id from memberships m where m.company_id = p.company_id and m.removed_at is null order by (m.role = 'owner') desc, m.created_at limit 1),
       p.id, left(coalesce(nullif(p.objective, ''), p.title), 4000), 'draft', 'manual'
from projects p
where not exists (select 1 from studio_plans s where s.project_id = p.id)
  and exists (select 1 from memberships m where m.company_id = p.company_id and m.removed_at is null);
