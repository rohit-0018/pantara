-- 0002_work · jobs, market, projects, job rooms, money, score history (design/05 §Jobs, §Projects, §Messages, §Money; design/08)

-- ───────────────────────────── plans & job types ─────────────────────────────
create table plans (
  code text primary key,
  name text not null,
  features jsonb not null default '{}'::jsonb
);
insert into plans (code, name, features) values ('standard', 'Standard', '{"fee_bps": 250}'::jsonb);
alter table companies add constraint companies_plan_fk foreign key (plan) references plans(code);

create table job_types (
  code text primary key,
  field_id text not null references fields(id),
  name text not null,
  active boolean not null default true,
  position int not null default 0
);

-- ───────────────────────────── projects (jobs reference them) ─────────────────────────────
create table projects (
  id uuid primary key,
  code text not null unique,
  company_id uuid not null references companies(id),
  title text not null,
  objective text null,
  state_cache text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  demo boolean not null default false
);
create trigger projects_updated before update on projects for each row execute function set_updated_at();

-- ───────────────────────────── jobs ─────────────────────────────
create table jobs (
  id uuid primary key,
  code text not null unique,
  company_id uuid not null references companies(id),
  holder_company_id uuid null references companies(id),
  project_id uuid null references projects(id),
  title text not null,
  description text not null default '',
  field_id text not null references fields(id),
  job_type_code text null references job_types(code),
  price bigint not null check (price >= 0),
  currency text not null,
  deadline timestamptz null,
  criteria jsonb not null default '[]'::jsonb,
  payment_terms jsonb not null default '{"hold": "on_accept", "kinds": ["fiat"], "upfront_pct": 0}'::jsonb,
  visibility text not null default 'public' check (visibility in ('public', 'members', 'society')),
  society_id uuid null,
  state text not null default 'draft' check (state in ('draft', 'open', 'accepted', 'delivered', 'confirmed', 'paid', 'withdrawn', 'expired', 'handed_back', 'disputed')),
  posted_at timestamptz null,
  accepted_at timestamptz null,
  delivered_at timestamptz null,
  confirmed_at timestamptz null,
  paid_at timestamptz null,
  withdrawn_reason text null,
  reposted_from uuid null references jobs(id),
  template_id uuid null,
  search tsvector generated always as (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  demo boolean not null default false,
  check (visibility <> 'society' or society_id is not null),
  check (holder_company_id is null or holder_company_id <> company_id)
);
create index jobs_market_idx on jobs (state, posted_at desc);
create index jobs_company_idx on jobs (company_id);
create index jobs_holder_idx on jobs (holder_company_id);
create index jobs_field_idx on jobs (field_id);
create index jobs_society_idx on jobs (society_id);
create index jobs_deadline_idx on jobs (deadline) where state = 'open';
create index jobs_search_idx on jobs using gin (search);
create trigger jobs_updated before update on jobs for each row execute function set_updated_at();

create table job_drafts (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  body jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index job_drafts_company_idx on job_drafts (company_id, updated_at desc);

create table job_templates (
  id uuid primary key,
  company_id uuid not null references companies(id),
  name text not null,
  body jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table job_invitations (
  id uuid primary key,
  job_id uuid not null references jobs(id),
  company_id uuid not null references companies(id),
  invited_by uuid not null references persons(id),
  state text not null default 'sent' check (state in ('sent', 'accepted', 'declined', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (job_id, company_id)
);

create table job_questions (
  id uuid primary key,
  job_id uuid not null references jobs(id),
  asked_by_company_id uuid not null references companies(id),
  asked_by_person_id uuid not null references persons(id),
  body text not null,
  answer text null,
  answered_by_person_id uuid null references persons(id),
  answered_at timestamptz null,
  created_at timestamptz not null default now()
);
create index job_questions_job_idx on job_questions (job_id, created_at);

create table counter_offers (
  id uuid primary key,
  job_id uuid not null references jobs(id),
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  price bigint null check (price is null or price >= 0),
  currency text not null,
  deadline timestamptz null,
  note text null,
  state text not null default 'proposed' check (state in ('proposed', 'accepted', 'refused', 'withdrawn', 'superseded')),
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create index counter_offers_job_idx on counter_offers (job_id, created_at desc);

create table confirmations (
  job_id uuid not null references jobs(id),
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  at timestamptz not null default now(),
  note text null,
  primary key (job_id, by_company_id)
);
-- SPEC §A job · U3: only a party to the job can confirm it, and the database says so.
create or replace function confirmations_party_only() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from jobs j where j.id = new.job_id and new.by_company_id in (j.company_id, j.holder_company_id)) then
    raise exception 'only the poster or the holder can confirm a job' using errcode = 'check_violation', constraint = 'confirmations_party';
  end if;
  return new;
end $$;
create trigger confirmations_party before insert on confirmations for each row execute function confirmations_party_only();

create table hand_ons (
  id uuid primary key,
  job_id uuid not null references jobs(id),
  from_company_id uuid not null references companies(id),
  to_company_id uuid not null references companies(id),
  proposed_by uuid not null references persons(id),
  state text not null default 'proposed' check (state in ('proposed', 'agreed', 'refused', 'withdrawn')),
  reason text not null,
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  check (from_company_id <> to_company_id)
);

create table job_views (
  job_id uuid not null references jobs(id),
  day date not null,
  count int not null default 0,
  primary key (job_id, day)
);

create table saved_jobs (
  company_id uuid not null references companies(id),
  job_id uuid not null references jobs(id),
  person_id uuid not null references persons(id),
  at timestamptz not null default now(),
  primary key (company_id, job_id)
);

create table saved_searches (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  name text not null,
  params jsonb not null default '{}'::jsonb,
  last_run_at timestamptz null,
  last_seen_count int not null default 0,
  created_at timestamptz not null default now()
);

create table score_history (
  id uuid primary key,
  company_id uuid not null references companies(id),
  at timestamptz not null default now(),
  score int not null,
  components jsonb not null default '{}'::jsonb,
  cause_event_id uuid null references events(id)
);
create index score_history_company_idx on score_history (company_id, at desc);

-- ───────────────────────────── project structure ─────────────────────────────
create table project_jobs (
  project_id uuid not null references projects(id),
  job_id uuid not null references jobs(id),
  position int not null default 0,
  primary key (project_id, job_id)
);

create table project_dependencies (
  project_id uuid not null references projects(id),
  job_id uuid not null references jobs(id),
  depends_on_job_id uuid not null references jobs(id),
  primary key (project_id, job_id, depends_on_job_id),
  check (job_id <> depends_on_job_id)
);
-- SPEC §Projects · U1: a dependency that would close a loop is refused by the database.
create or replace function project_dependencies_no_cycle() returns trigger language plpgsql as $$
begin
  if exists (
    with recursive walk(job_id) as (
      select new.depends_on_job_id
      union
      select d.depends_on_job_id from project_dependencies d join walk w on d.job_id = w.job_id where d.project_id = new.project_id
    )
    select 1 from walk where walk.job_id = new.job_id
  ) then
    raise exception 'that dependency would make a loop' using errcode = 'check_violation', constraint = 'project_dependencies_cycle';
  end if;
  return new;
end $$;
create trigger project_dependencies_cycle before insert or update on project_dependencies for each row execute function project_dependencies_no_cycle();

create table project_members (
  project_id uuid not null references projects(id),
  company_id uuid not null references companies(id),
  part text not null default '',
  invited_by uuid not null references persons(id),
  state text not null default 'invited' check (state in ('invited', 'joined', 'left')),
  created_at timestamptz not null default now(),
  primary key (project_id, company_id)
);

-- ───────────────────────────── conversations (job rooms now; direct and society rooms use the same tables) ─────────────────────────────
create table conversations (
  id uuid primary key,
  kind text not null check (kind in ('direct', 'job', 'society')),
  job_id uuid null references jobs(id),
  society_id uuid null,
  title text null,
  last_message_at timestamptz null,
  created_at timestamptz not null default now(),
  demo boolean not null default false
);
create unique index conversations_job_idx on conversations (job_id) where kind = 'job';

create table conversation_members (
  conversation_id uuid not null references conversations(id),
  company_id uuid not null references companies(id),
  muted boolean not null default false,
  archived boolean not null default false,
  last_read_at timestamptz null,
  primary key (conversation_id, company_id)
);

create table messages (
  id uuid primary key,
  conversation_id uuid not null references conversations(id),
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  body text not null,
  file_id uuid null references files(id),
  state text not null default 'delivered' check (state in ('delivered', 'held', 'released')),
  held_reason text null,
  search tsvector generated always as (to_tsvector('english', coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  edited_at timestamptz null,
  deleted_at timestamptz null
);
create index messages_conversation_idx on messages (conversation_id, created_at);
create index messages_search_idx on messages using gin (search);

create table requests (
  id uuid primary key,
  kind text not null check (kind in ('introduction', 'offer', 'invitation', 'vouch', 'hand_on', 'counter_offer')),
  from_company_id uuid not null references companies(id),
  to_company_id uuid not null references companies(id),
  via_company_id uuid null references companies(id),
  subject_type text not null,
  subject_id uuid not null,
  body text null,
  state text not null default 'open' check (state in ('open', 'accepted', 'declined', 'expired')),
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create index requests_to_idx on requests (to_company_id, state, created_at desc);

-- ───────────────────────────── money (design/08: a mirror of the rail, never custody) ─────────────────────────────
create table payout_destinations (
  id uuid primary key,
  company_id uuid not null references companies(id),
  rail text not null,
  label text not null,
  masked text not null,
  rail_ref text not null,
  currency text not null,
  verified_at timestamptz null,
  removed_at timestamptz null,
  created_at timestamptz not null default now()
);

create table holds (
  id uuid primary key,
  job_id uuid not null unique references jobs(id),
  payer_company_id uuid not null references companies(id),
  payee_company_id uuid null references companies(id),
  amount bigint not null check (amount >= 0),
  currency text not null,
  fee_bps int not null default 250,
  fee_minor bigint null,
  rail text not null,
  rail_ref text null,
  rail_release_ref text null,
  state text not null default 'pending' check (state in ('pending', 'held', 'released', 'refunded', 'split', 'frozen', 'cancelled')),
  held_at timestamptz null,
  released_at timestamptz null,
  payee_minor bigint null,
  decided_by uuid null references persons(id),
  decision_reason text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index holds_payer_idx on holds (payer_company_id, state);
create index holds_payee_idx on holds (payee_company_id, state);
create trigger holds_updated before update on holds for each row execute function set_updated_at();

create table ledger_entries (
  id uuid primary key,
  at timestamptz not null default now(),
  account text not null,
  company_id uuid null references companies(id),
  job_id uuid null references jobs(id),
  hold_id uuid null references holds(id),
  amount bigint not null,
  currency text not null,
  kind text not null check (kind in ('hold', 'release', 'fee', 'refund', 'split', 'payout', 'chargeback', 'adjustment')),
  ref text not null,
  created_at timestamptz not null default now()
);
create index ledger_entries_ref_idx on ledger_entries (ref);
create index ledger_entries_company_idx on ledger_entries (company_id, at desc);
-- double entry: every ref sums to zero per currency; a test asserts this after every money act
create view ledger_balances as select ref, currency, sum(amount) as balance from ledger_entries group by ref, currency;

create table payments (
  id uuid primary key,
  hold_id uuid not null references holds(id),
  rail text not null,
  rail_ref text not null,
  amount bigint not null,
  currency text not null,
  state text not null default 'created' check (state in ('created', 'authorised', 'captured', 'failed', 'refunded')),
  raw jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index payments_rail_ref_idx on payments (rail, rail_ref);
create trigger payments_updated before update on payments for each row execute function set_updated_at();

create table payouts (
  id uuid primary key,
  company_id uuid not null references companies(id),
  hold_id uuid null references holds(id),
  amount bigint not null check (amount > 0),
  currency text not null,
  rail text not null,
  destination_id uuid not null references payout_destinations(id),
  state text not null default 'requested' check (state in ('requested', 'sent', 'settled', 'failed')),
  rail_ref text null,
  error text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payouts_company_idx on payouts (company_id, created_at desc);
create trigger payouts_updated before update on payouts for each row execute function set_updated_at();

create table invoices (
  id uuid primary key,
  number text not null unique,
  kind text not null default 'work' check (kind in ('work', 'fee')),
  job_id uuid not null references jobs(id),
  hold_id uuid null references holds(id),
  from_company_id uuid null references companies(id),
  to_company_id uuid not null references companies(id),
  amount bigint not null,
  fee_minor bigint not null default 0,
  vat_minor bigint not null default 0,
  currency text not null,
  state text not null default 'issued' check (state in ('draft', 'issued', 'paid', 'void')),
  issued_at timestamptz null,
  paid_at timestamptz null,
  pdf_file_id uuid null references files(id),
  created_at timestamptz not null default now()
);
create index invoices_to_idx on invoices (to_company_id, created_at desc);
create index invoices_from_idx on invoices (from_company_id, created_at desc);

create table rail_webhooks (
  id uuid primary key,
  rail text not null,
  event_id text not null,
  kind text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz null,
  error text null,
  payload jsonb not null default '{}'::jsonb,
  unique (rail, event_id)
);
