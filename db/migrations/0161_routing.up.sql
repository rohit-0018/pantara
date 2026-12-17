-- 0161_routing · Checklist 49-51, 55: where each job is offered (design/52-routing.md).
-- A job is offered in steps, the first that fits wins: the company's own team, then people the owner already knows, then the owner's own
-- choice (one company or one society), then the whole Market. Steps 4-6 wait 48 hours each; route_next is what is still to try, and
-- route_moves_on says whether the job moves on by itself when nobody takes it (else route_waiting_at puts it on the owner's to-do list).
alter table companies add column route_team_first boolean not null default true;
alter table companies add column route_known_first boolean not null default true;
alter table companies add column route_moves_on boolean not null default true;
-- the fields a team member works in: a job in one of them is offered to them first (step 4)
alter table memberships add column works_in text[] not null default '{}';

alter table jobs add column route text null check (route is null or route in ('capital', 'team', 'known', 'chosen', 'market', 'contest'));
alter table jobs add column route_next text[] not null default '{}';
alter table jobs add column route_until timestamptz null;
alter table jobs add column route_moves_on boolean not null default true;
alter table jobs add column route_waiting_at timestamptz null;
-- a step of a project that waits on the step before it: offered the moment that finishes (blocks, item 50.2)
alter table jobs add column route_held boolean not null default false;
-- team work (step 4): the team member doing it; done by the team is its own end state, with no fee and no score
alter table jobs add column team_person_id uuid null references persons(id);
alter table jobs add column team_taken_at timestamptz null;
alter table jobs drop constraint jobs_state_check;
alter table jobs add constraint jobs_state_check check (state in ('draft', 'open', 'accepted', 'delivered', 'confirmed', 'paid', 'withdrawn', 'expired', 'handed_back', 'disputed', 'team_done'));
create index jobs_route_due_idx on jobs (route_until) where state = 'open' and route_until is not null;

-- Bring your own people (item 55): a supplier invited by email to do one job here. The link lets them join, take that job privately,
-- get paid through Pantara and build a record; once claimed their company counts as one the owner brought (step 5).
create table supplier_invites (
  id uuid primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  invited_by uuid not null references persons(id),
  email text not null check (length(email) between 3 and 254),
  name text null check (name is null or length(name) between 1 and 120),
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  claimed_company_id uuid null references companies(id),
  claimed_at timestamptz null,
  withdrawn_at timestamptz null
);
create index supplier_invites_job_idx on supplier_invites (job_id);
create index supplier_invites_brought_idx on supplier_invites (company_id, claimed_company_id) where claimed_company_id is not null;
create unique index supplier_invites_live_idx on supplier_invites (job_id, lower(email)) where claimed_at is null and withdrawn_at is null;
