-- 0164_outcomes_sharing · Checklist Part 5 items 60, 67-68, 72-75 (design/55-outcomes-sharing.md).
--
-- outcomes: one row per finished brick (a confirmed or paid job, a piece Pantara AI made, the owner's own job marked done), written by the
-- background collection (outcomes/jobs.ts), never typed. It keeps what the work cost, how long it took, who did it, which checks passed and
-- the result measured before and after. It keeps no title, no description and no buyer's name: the library reads only field, type and
-- numbers. company_id (the business it was done for) is never read by the library; it is kept so the business learns from its own
-- outcomes and so its consent to share its accounts can be withdrawn.
create table outcomes (
  id uuid primary key,
  source text not null unique check (source ~ '^(job|ai|own):'),
  company_id uuid not null references companies(id) on delete cascade,
  job_id uuid null references jobs(id) on delete set null,
  plan_id uuid null references studio_plans(id) on delete set null,
  seq integer null,
  field_id text not null references fields(id),
  type_code text not null default '',
  doer text not null check (doer in ('people', 'ai', 'in_house')),
  doer_company_id uuid null references companies(id) on delete set null,
  cost_minor bigint null check (cost_minor is null or cost_minor >= 0),
  currency text null,
  credits integer null check (credits is null or credits >= 0),
  days numeric(8, 2) null check (days is null or days >= 0),
  on_time boolean null,
  checks_total integer not null default 0 check (checks_total >= 0),
  checks_passed integer not null default 0 check (checks_passed >= 0 and checks_passed <= checks_total),
  -- false: a direct offer, a room's job, demo work or a price an operator decided. It is on its own receipt, never in the shared figures
  in_library boolean not null default true,
  measure_kind text null check (measure_kind in ('website', 'plan')),
  measure_unit text null check (measure_unit is null or length(measure_unit) <= 60),
  before_value numeric null,
  before_at timestamptz null,
  after_value numeric null,
  after_at timestamptz null,
  measure_href text null check (measure_href is null or length(measure_href) <= 400),
  started_at timestamptz null,
  recheck_scan_id uuid null references visibility_scans(id) on delete set null,
  learned_at timestamptz null,
  -- the business's own accounts (sales, profit) at the time, only while its owner says yes (outcome_consents)
  accounts jsonb null,
  finished_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index outcomes_type_idx on outcomes (field_id, type_code) where in_library;
create index outcomes_company_idx on outcomes (company_id);
create index outcomes_doer_idx on outcomes (doer_company_id) where doer_company_id is not null;
create index outcomes_measuring_idx on outcomes (finished_at) where measure_kind is not null and after_value is null;

-- The library itself: every kind of brick (field and job type, '' for the whole field) by who did it and currency ('' for credits and
-- in-house work), rebuilt by the background aggregation. Figures under three outcomes are kept as thin and never shown as a number.
create table outcome_stats (
  field_id text not null references fields(id) on delete cascade,
  type_code text not null default '',
  doer text not null check (doer in ('people', 'ai', 'in_house')),
  currency text not null default '',
  n integer not null check (n >= 0),
  cost_p25 bigint null, cost_p50 bigint null, cost_p75 bigint null,
  days_p50 numeric(8, 2) null,
  checks_pct integer null check (checks_pct is null or checks_pct between 0 and 100),
  results_n integer not null default 0,
  results_up integer not null default 0,
  result_delta_p50 numeric null,
  result_unit text null,
  -- who did it best: doer companies with at least two outcomes of this kind, best first (never the buyers)
  best jsonb not null default '[]'::jsonb,
  accounts_n integer not null default 0,
  sales_p50 numeric null,
  updated_at timestamptz not null default now(),
  primary key (field_id, type_code, doer, currency)
);

-- The owner's yes to putting the business's own accounts (sales, profit) into the library, anonymised. No row, or false: they stay out.
create table outcome_consents (
  company_id uuid primary key references companies(id) on delete cascade,
  accounts boolean not null default false,
  decided_by uuid not null references persons(id),
  decided_at timestamptz not null default now()
);

-- Copy a real business's plan (item 73): the owner allows it, and the copies made from it are counted.
alter table projects add column copy_allowed boolean not null default false;
alter table projects add column copy_allowed_at timestamptz null;
alter table projects add column copied_from uuid null references projects(id) on delete set null;
create index projects_copy_allowed_idx on projects (copy_allowed_at desc) where copy_allowed;

-- Shareable results (item 74): the free business check, the live website's latest check, a finished milestone (a plan whose work is all
-- done). Private until the owner shares; stopping kills the link, and sharing again makes a new one.
create table shares (
  id text primary key check (id ~ '^[A-Za-z0-9]{12}$'),
  company_id uuid not null references companies(id) on delete cascade,
  kind text not null check (kind in ('business_check', 'website', 'milestone')),
  subject text not null check (length(subject) between 1 and 300),
  created_by uuid not null references persons(id),
  created_at timestamptz not null default now(),
  stopped_at timestamptz null,
  stopped_by uuid null references persons(id)
);
create unique index shares_live_idx on shares (company_id, kind, subject) where stopped_at is null;

-- A way in for other AI tools (item 75): a company's keys, kept only as a hash; shown once when made. A key acts as the owner who made it,
-- while they hold their seat. may_post: work it sends goes on the Market at once; otherwise it waits as a draft for the owner to post.
create table api_keys (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  person_id uuid not null references persons(id),
  name text not null check (length(name) between 1 and 80),
  prefix text not null check (length(prefix) between 6 and 16),
  hash text not null unique,
  may_post boolean not null default false,
  created_at timestamptz not null default now(),
  last_used_at timestamptz null,
  revoked_at timestamptz null,
  revoked_by uuid null references persons(id)
);
create index api_keys_company_idx on api_keys (company_id, created_at desc);

-- Each piece of work a key sent: the draft it waits in, then the job it became once posted.
create table api_work (
  id uuid primary key,
  key_id uuid not null references api_keys(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  draft_id uuid null,
  job_id uuid null references jobs(id) on delete set null,
  title text not null check (length(title) between 1 and 160),
  created_at timestamptz not null default now(),
  posted_at timestamptz null
);
create index api_work_key_idx on api_work (key_id, created_at desc);
create unique index api_work_draft_idx on api_work (draft_id) where draft_id is not null;
