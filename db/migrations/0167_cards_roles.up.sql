-- 0167_cards_roles · Checklist 78-79, 82-83 (the work card and the social card, Pantara Life's questions) and 96-97 (project roles).
-- design/58-cards-roles.md.

-- ── The social card (Pantara Life): what someone is building, looking for, can offer and commit, how they like to work and what they are
-- into. Added to the one social card each person already has (0046); each line's audience sits in `shown` beside the old ones.
alter table social_cards
  add column looking_for text[] not null default '{}' check (looking_for <@ array['cofounder', 'mentor', 'mentee', 'investors', 'invest', 'collaborators', 'near', 'intro']::text[]),
  add column intro_to text null check (length(intro_to) <= 160),
  add column building text null check (length(building) <= 160),
  add column join_something boolean not null default false,
  add column offer text null check (length(offer) <= 300),
  add column commit_hours integer null check (commit_hours between 0 and 100),
  add column commit_from date null,
  add column commit_money_minor bigint null check (commit_money_minor >= 0),
  add column commit_currency text null check (commit_currency is null or commit_currency in ('GBP', 'EUR', 'USD', 'USDC')),
  add column would_move boolean null,
  add column pace text null check (pace in ('steady', 'fast')),
  add column risk text null check (risk in ('low', 'some', 'high')),
  add column setting text null check (setting in ('in_person', 'remote', 'either')),
  add column work_roles text[] not null default '{}' check (work_roles <@ array['building', 'selling', 'running', 'funding']::text[]),
  add column sports text[] not null default '{}' check (cardinality(sports) <= 12),
  add column places text[] not null default '{}' check (cardinality(places) <= 12),
  -- the "Open to co-founding" switch
  add column cofounding boolean not null default false,
  -- an investor's past investments: [{ name, year, note }], shown only to whom they choose (its audience starts at "Only me")
  add column investments jsonb not null default '[]' check (jsonb_typeof(investments) = 'array' and jsonb_array_length(investments) <= 20),
  -- the first-time questions: when they were finished or set aside, which were answered, and when Pantara AI last drafted the card
  add column asked_at timestamptz null,
  add column answered text[] not null default '{}',
  add column drafted_at timestamptz null;

-- ── The work card: who sees each line (fields, what they sell, licences, past work, what clients wrote, trust score, badges), and what the
-- person sells and at what price. The rest of the card is read from the record, so the identity check and the score are the same ones.
create table work_cards (
  person_id uuid primary key references persons(id) on delete cascade,
  shown jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table work_offers (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  title text not null check (length(title) between 2 and 120),
  price_minor bigint not null check (price_minor >= 0),
  currency text not null check (currency in ('GBP', 'EUR', 'USD', 'USDC')),
  unit text not null default 'job' check (unit in ('job', 'hour', 'day', 'month')),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index work_offers_person_idx on work_offers (person_id, position);

-- ── Project roles: one owner per project; managers, members and viewers are people; an invited company stays a project_members row.
create table project_roles (
  project_id uuid not null references projects(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  role text not null check (role in ('owner', 'manager', 'member', 'viewer')),
  -- what a viewer may read, as the owner shares it
  sections text[] not null default '{}' check (sections <@ array['plans', 'memory', 'money', 'activity', 'files']::text[]),
  added_by uuid null references persons(id),
  created_at timestamptz not null default now(),
  primary key (project_id, person_id)
);
create unique index project_roles_one_owner on project_roles (project_id) where role = 'owner';
create index project_roles_person_idx on project_roles (person_id);

-- what an invited company may read beyond its own bricks, as the owner shares it
alter table project_members add column sections text[] not null default '{}' check (sections <@ array['plans', 'memory', 'money', 'activity', 'files']::text[]);

-- a brick given to a person (a member, or one of an invited company's own people) or to an invited company. A brick is a plan's row
-- (plan_id, seq) or a job in the project.
create table project_brick_hands (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  plan_id uuid null references studio_plans(id) on delete cascade,
  seq integer null,
  job_id uuid null references jobs(id) on delete cascade,
  person_id uuid null references persons(id) on delete cascade,
  company_id uuid null references companies(id) on delete cascade,
  added_by uuid not null references persons(id),
  created_at timestamptz not null default now(),
  check ((plan_id is not null and seq is not null and job_id is null) or (plan_id is null and seq is null and job_id is not null)),
  check ((person_id is null) <> (company_id is null))
);
create unique index project_brick_hands_once on project_brick_hands (project_id, coalesce(plan_id::text, job_id::text), coalesce(seq, 0), coalesce(person_id, company_id));

-- a job a member suggests: it waits on the to-do list for an owner or a manager
create table project_job_suggestions (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  by_person_id uuid not null references persons(id) on delete cascade,
  title text not null check (length(title) between 3 and 160),
  why text null check (length(why) <= 400),
  state text not null default 'waiting' check (state in ('waiting', 'taken', 'dismissed')),
  decided_by uuid null references persons(id),
  created_at timestamptz not null default now()
);
create index project_job_suggestions_project_idx on project_job_suggestions (project_id, state);

-- a comment on a project: viewers and invited companies may say something, never change anything
create table project_comments (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  by_person_id uuid not null references persons(id) on delete cascade,
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index project_comments_project_idx on project_comments (project_id, created_at desc);

-- a project the owner closed: it reads, nothing changes
alter table projects add column closed_at timestamptz null, add column closed_by uuid null references persons(id);

-- every project has its owner: the company's first owner, for the projects there are
insert into project_roles (project_id, person_id, role)
select p.id, (select m.person_id from memberships m where m.company_id = p.company_id and m.role = 'owner' and m.removed_at is null order by m.created_at limit 1), 'owner'
from projects p
where exists (select 1 from memberships m where m.company_id = p.company_id and m.role = 'owner' and m.removed_at is null)
on conflict do nothing;
