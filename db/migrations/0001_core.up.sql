-- 0001_core · the kernel tables plus accounts & companies (design/05-data-model.md)
create extension if not exists citext;
create extension if not exists pgcrypto;

-- updated_at maintenance
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────────── core ─────────────────────────────
create table sequences (
  name text primary key,
  value bigint not null default 0
);

create table events (
  id uuid primary key,
  at timestamptz not null default now(),
  name text not null,
  actor_person_id uuid null,
  actor_company_id uuid null,
  subject_type text not null,
  subject_id uuid not null,
  data jsonb not null default '{}'::jsonb,
  request_id text null,
  op_id uuid null,
  demo boolean not null default false
);
create index events_subject_idx on events (subject_type, subject_id, at);
create index events_name_idx on events (name, at);
create index events_actor_company_idx on events (actor_company_id, at);
create unique index events_op_idx on events (actor_person_id, op_id) where op_id is not null;

create table jobs_queue (
  id uuid primary key,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  run_at timestamptz not null default now(),
  attempts int not null default 0,
  max_attempts int not null default 8,
  locked_at timestamptz null,
  locked_by text null,
  done_at timestamptz null,
  failed_at timestamptz null,
  error text null,
  created_at timestamptz not null default now()
);
create index jobs_queue_due_idx on jobs_queue (run_at) where done_at is null and failed_at is null;

create table schedules (
  name text primary key,
  cron text not null,
  kind text not null,
  payload jsonb not null default '{}'::jsonb,
  last_run_at timestamptz null,
  enabled boolean not null default true
);

create table mail_outbox (
  id uuid primary key,
  to_email citext not null,
  template text not null,
  data jsonb not null default '{}'::jsonb,
  state text not null default 'queued' check (state in ('queued','sent','failed')),
  provider_id text null,
  error text null,
  attempts int not null default 0,
  sent_at timestamptz null,
  created_at timestamptz not null default now()
);
create index mail_outbox_state_idx on mail_outbox (state, created_at);

create table files (
  id uuid primary key,
  owner_company_id uuid null,
  owner_person_id uuid null,
  kind text not null,
  mime text not null,
  bytes bigint not null,
  sha256 text not null,
  storage_key text not null,
  scanned_at timestamptz null,
  scan_result text not null default 'pending' check (scan_result in ('pending','clean','infected','error')),
  created_at timestamptz not null default now(),
  demo boolean not null default false
);

create table faults (
  id uuid primary key,
  code text not null unique,
  at timestamptz not null default now(),
  route text null,
  message text not null,
  stack text null,
  request_id text null,
  person_id uuid null,
  seen_at timestamptz null,
  cleared_at timestamptz null,
  cleared_by uuid null
);
create index faults_at_idx on faults (at desc);

create table rate_attempts (
  id bigserial primary key,
  gate text not null,
  subject_hash text not null,
  at timestamptz not null default now()
);
create index rate_attempts_idx on rate_attempts (gate, subject_hash, at);

create table settings_kv (
  scope text not null,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (scope, key)
);

-- ───────────────────────── accounts & companies ─────────────────────────
create table persons (
  id uuid primary key,
  email citext not null unique,
  email_pending citext null,
  password_hash text not null,
  verified_at timestamptz null,
  name text null,
  headline text null,
  bio text null,
  is_operator boolean not null default false,
  state text not null default 'active' check (state in ('active','deletion_requested','deleted')),
  timezone text not null default 'Europe/London',
  currency text not null default 'GBP',
  date_format text not null default 'dd MMM yyyy',
  totp_secret_enc text null,
  totp_enabled_at timestamptz null,
  contact_rule text not null default 'anyone' check (contact_rule in ('anyone','worked_with','nobody')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  demo boolean not null default false
);
create trigger persons_updated before update on persons for each row execute function set_updated_at();

create table recovery_codes (
  person_id uuid not null references persons(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz null,
  primary key (person_id, code_hash)
);

create table email_codes (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  purpose text not null check (purpose in ('verify','reset','change_email','signin_2fa')),
  code_hash text not null,
  target_email citext null,
  expires_at timestamptz not null,
  used_at timestamptz null,
  attempts int not null default 0,
  created_at timestamptz not null default now()
);
create index email_codes_person_idx on email_codes (person_id, purpose, created_at desc);

create table companies (
  id uuid primary key,
  handle citext not null unique,
  name text not null,
  kind text not null default 'company' check (kind in ('company','individual')),
  trade text null,
  location text null,
  size text null,
  description text null,
  logo_file_id uuid null references files(id),
  photo_file_id uuid null references files(id),
  plan text not null default 'standard',
  state text not null default 'active' check (state in ('active','restricted','suspended','removed')),
  state_reason text null,
  score int not null default 0,
  score_components jsonb not null default '{}'::jsonb,
  in_directory boolean not null default true,
  availability text null,
  availability_note text null,
  personal_profile_attached boolean not null default true,
  race_opt_in boolean not null default false,
  vat_number text null,
  vat_rate numeric(5,2) null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  demo boolean not null default false
);
create trigger companies_updated before update on companies for each row execute function set_updated_at();

create table handle_history (
  old_handle citext primary key,
  company_id uuid not null references companies(id) on delete cascade,
  changed_at timestamptz not null default now()
);

create table reserved_handles (handle citext primary key);

create table fields (
  id text primary key,
  name text not null,
  gloss text not null default '',
  open boolean not null default true,
  requires_licence_kind text null,
  hue_solid text not null,
  hue_room text not null,
  hue_deep text not null,
  position int not null default 0
);

create table company_fields (
  company_id uuid not null references companies(id) on delete cascade,
  field_id text not null references fields(id),
  kind text not null check (kind in ('worked','wanted')),
  primary key (company_id, field_id, kind)
);

create table memberships (
  id uuid primary key,
  person_id uuid not null references persons(id),
  company_id uuid not null references companies(id),
  role text not null check (role in ('owner','manager','viewer')),
  created_at timestamptz not null default now(),
  created_by uuid null,
  removed_at timestamptz null,
  unique (person_id, company_id)
);
create index memberships_company_idx on memberships (company_id) where removed_at is null;

-- a company can never be left without an active owner (SPEC §People · 8, U5)
create or replace function memberships_keep_an_owner() returns trigger language plpgsql as $$
declare owners int;
begin
  if (tg_op = 'UPDATE' and old.role = 'owner' and old.removed_at is null
      and (new.role <> 'owner' or new.removed_at is not null))
     or (tg_op = 'DELETE' and old.role = 'owner' and old.removed_at is null) then
    perform 1 from companies where id = old.company_id for update;
    select count(*) into owners from memberships
      where company_id = old.company_id and role = 'owner' and removed_at is null and id <> old.id;
    if owners = 0 then
      raise exception 'last_owner' using errcode = 'P0001', hint = 'A company must keep at least one owner';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger memberships_keep_an_owner before update or delete on memberships
  for each row execute function memberships_keep_an_owner();

create table sessions (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid null references companies(id),
  token_hash text not null unique,
  device_label text not null default '',
  ua text not null default '',
  ip_hash text not null default '',
  country text null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz null,
  revoked_reason text null
);
create index sessions_person_idx on sessions (person_id) where revoked_at is null;

create table member_invites (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  email citext not null,
  role text not null check (role in ('owner','manager','viewer')),
  token_hash text not null unique,
  invited_by uuid not null references persons(id),
  expires_at timestamptz not null,
  accepted_at timestamptz null,
  withdrawn_at timestamptz null,
  created_at timestamptz not null default now()
);

create table invite_links (
  id uuid primary key,
  code text not null unique,
  created_by uuid not null references persons(id),
  cap int not null,
  used int not null default 0,
  revoked_at timestamptz null,
  note text null,
  created_at timestamptz not null default now()
);

create table invite_uses (
  invite_link_id uuid not null references invite_links(id),
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  at timestamptz not null default now(),
  primary key (invite_link_id, person_id)
);

create table social_links (
  id uuid primary key,
  company_id uuid null references companies(id) on delete cascade,
  person_id uuid null references persons(id) on delete cascade,
  kind text not null,
  url text not null,
  created_at timestamptz not null default now(),
  check (company_id is not null or person_id is not null)
);

create table identity_checks (
  id uuid primary key,
  person_id uuid null references persons(id),
  company_id uuid null references companies(id),
  kind text not null check (kind in ('person','entity','investor')),
  provider text not null,
  provider_ref text null,
  state text not null check (state in ('started','passed','failed','expired')),
  checked_by text null,
  checked_at timestamptz null,
  evidence_file_id uuid null references files(id),
  notes text null,
  created_at timestamptz not null default now(),
  check (state = 'started' or (checked_by is not null and checked_at is not null))
);

create table terms_versions (
  id uuid primary key,
  kind text not null check (kind in ('terms','data_policy')),
  version text not null,
  body_md text not null,
  material boolean not null default false,
  published_at timestamptz not null default now(),
  unique (kind, version)
);

create table terms_acceptances (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  terms_version_id uuid not null references terms_versions(id),
  at timestamptz not null default now(),
  ip_hash text not null default ''
);
create index terms_acceptances_person_idx on terms_acceptances (person_id, at desc);

create table consents (
  person_id uuid not null references persons(id) on delete cascade,
  key text not null,
  allowed boolean not null,
  at timestamptz not null default now(),
  primary key (person_id, key)
);

create table data_exports (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  state text not null default 'queued' check (state in ('queued','running','done','failed')),
  file_id uuid null references files(id),
  error text null,
  requested_at timestamptz not null default now(),
  done_at timestamptz null
);

create table deletion_requests (
  id uuid primary key,
  person_id uuid not null references persons(id),
  state text not null default 'scheduled' check (state in ('scheduled','running','done','cancelled')),
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz not null,
  done_at timestamptz null,
  report jsonb null
);

create table notifications (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid null references companies(id),
  category text not null,
  kind text not null,
  title text not null,
  body text null,
  href text not null,
  read_at timestamptz null,
  emailed_at timestamptz null,
  digested_at timestamptz null,
  event_id uuid null,
  created_at timestamptz not null default now()
);
create index notifications_inbox_idx on notifications (person_id, read_at, created_at desc);

create table notification_prefs (
  person_id uuid not null references persons(id) on delete cascade,
  category text not null,
  product boolean not null default true,
  email text not null default 'each' check (email in ('each','digest','off')),
  primary key (person_id, category)
);

create table admin_actions (
  id uuid primary key,
  at timestamptz not null default now(),
  actor_person_id uuid not null references persons(id),
  action text not null,
  subject_type text not null,
  subject_id uuid not null,
  reason text null,
  data jsonb not null default '{}'::jsonb
);
create index admin_actions_at_idx on admin_actions (at desc);

create table support_tickets (
  id uuid primary key,
  reference text not null unique,
  person_id uuid null references persons(id),
  email citext not null,
  subject text not null,
  body text not null,
  fault_code text null,
  state text not null default 'open' check (state in ('open','answered','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger support_tickets_updated before update on support_tickets for each row execute function set_updated_at();

-- append-only tables: the app role may not update or delete them
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'pantara_app') then
    revoke update, delete on events, admin_actions from pantara_app;
  end if;
end $$;
