-- 0127_crm · Contacts, the umbrella CRM (client chat 2026-12-03; design/42). A company's contacts, seen by every member of it unless one is kept
-- private (its owner's alone); each with handles on any channel, a person's own marks, a timeline, and 14-day watches for mutuals.
create table crm_contacts (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  owner_person_id uuid not null references persons(id) on delete cascade,
  private boolean not null default false,
  name text not null check (length(name) between 1 and 120),
  headline text null check (length(headline) <= 200),
  org text null check (length(org) <= 120),
  linked_company_id uuid null references companies(id) on delete set null,
  linked_person_id uuid null references persons(id) on delete set null,
  topics text[] not null default '{}',
  last_touch_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  demo boolean not null default false
);
create index crm_contacts_company_idx on crm_contacts (company_id, last_touch_at desc nulls last);
create index crm_contacts_linked_idx on crm_contacts (linked_company_id) where linked_company_id is not null;

-- one value a channel within a scope: the company's team contacts ('team') or one person's private ones (their id), so an import joins and
-- never duplicates
create table crm_handles (
  contact_id uuid not null references crm_contacts(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  scope text not null,
  channel text not null check (channel in ('email', 'phone', 'x', 'telegram', 'whatsapp', 'linkedin', 'instagram', 'substack', 'granola', 'web')),
  value text not null check (length(value) between 1 and 200),
  source text not null default 'manual' check (length(source) <= 40),
  created_at timestamptz not null default now(),
  primary key (contact_id, channel, value)
);
create unique index crm_handles_scope_uq on crm_handles (company_id, scope, channel, value);

create table crm_marks (
  contact_id uuid not null references crm_contacts(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  mark text not null check (mark in ('priority', 'close', 'favourite')),
  created_at timestamptz not null default now(),
  primary key (contact_id, person_id, mark)
);
create index crm_marks_person_idx on crm_marks (person_id, mark);

create table crm_events (
  id uuid primary key,
  contact_id uuid not null references crm_contacts(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  person_id uuid null references persons(id) on delete set null,
  kind text not null check (kind in ('note', 'message', 'update', 'life', 'article', 'reply')),
  channel text not null check (channel in ('pantara', 'email', 'phone', 'x', 'telegram', 'whatsapp', 'linkedin', 'instagram', 'substack', 'granola', 'web', 'meeting')),
  direction text not null default 'none' check (direction in ('in', 'out', 'none')),
  title text null check (length(title) <= 200),
  body text not null default '' check (length(body) <= 8000),
  url text null check (length(url) <= 500),
  message_id uuid null references messages(id) on delete set null,
  at timestamptz not null default now(),
  demo boolean not null default false
);
create index crm_events_contact_idx on crm_events (contact_id, at desc);
create index crm_events_company_idx on crm_events (company_id, at desc);
create unique index crm_events_message_uq on crm_events (contact_id, message_id) where message_id is not null;

create table crm_watches (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  contact_id uuid null references crm_contacts(id) on delete cascade,
  target_company_id uuid null references companies(id) on delete cascade,
  label text not null check (length(label) between 1 and 120),
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  stopped_at timestamptz null,
  last_run_at timestamptz null,
  runs int not null default 0,
  demo boolean not null default false,
  check (contact_id is not null or target_company_id is not null)
);
create index crm_watches_due_idx on crm_watches (ends_at) where stopped_at is null;

create table crm_finds (
  id uuid primary key,
  watch_id uuid not null references crm_watches(id) on delete cascade,
  kind text not null check (kind in ('path', 'team', 'contact')),
  key text not null check (length(key) <= 200),
  line text not null check (length(line) <= 400),
  href text null check (length(href) <= 300),
  found_at timestamptz not null default now(),
  unique (watch_id, key)
);

create table crm_topics (
  person_id uuid not null references persons(id) on delete cascade,
  topic text not null check (length(topic) between 2 and 40),
  created_at timestamptz not null default now(),
  primary key (person_id, topic)
);

create table crm_channel_asks (
  person_id uuid not null references persons(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  channel text not null check (channel in ('email', 'x', 'telegram', 'whatsapp', 'linkedin', 'instagram', 'substack', 'granola', 'plaid')),
  asked_at timestamptz not null default now(),
  primary key (person_id, channel)
);
