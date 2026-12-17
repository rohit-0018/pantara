-- 0168_synergy · The Synergy engine (client checklist, Part 6 items 89-95; design/59-synergy.md). Where two members or businesses could
-- be useful to each other: the links are worked out in the background (synergy/jobs.ts) from what each lets others see, kept here one row a
-- link, and read with plain indexed queries. The supply map, the complement pairs and how much each factor counts are data an operator
-- changes on /ops/synergy; nothing about who someone is (age, gender, ethnicity, religion, photos) is ever a factor.

-- How much each factor counts. Seeded by seed:system (db/seed/system/synergy.ts), changed by an operator, never by a plan or a payment.
create table synergy_factors (
  key text primary key check (key ~ '^[a-z][a-z_]{1,40}$'),
  label text not null check (char_length(label) between 2 and 120),
  weight numeric(6, 2) not null check (weight between 0 and 100),
  about text not null default '' check (char_length(about) <= 300),
  updated_by uuid null references persons(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- The supply map: which industry (a bracket or a sub-bracket, `farming` or `hospitality.cafes`) sells to which. Written by hand for the 20
-- brackets; receipts (who actually pays whom) move `weight` and add rows of their own (synergy.learnSupply). `hand_weight` keeps the
-- hand-written weight, so learning never loses where it started.
create table supply_map (
  seller text not null check (seller ~ '^[a-z][a-z0-9.-]{1,60}$'),
  buyer text not null check (buyer ~ '^[a-z][a-z0-9.-]{1,60}$'),
  weight numeric(5, 2) not null default 1 check (weight between 0 and 10),
  hand_weight numeric(5, 2) null check (hand_weight is null or hand_weight between 0 and 10),
  receipts integer not null default 0 check (receipts >= 0),
  why text not null default '' check (char_length(why) <= 160),
  source text not null default 'hand' check (source in ('hand', 'receipts', 'operator')),
  updated_at timestamptz not null default now(),
  primary key (seller, buyer)
);
create index supply_map_buyer_idx on supply_map (buyer);

-- Which fields of work each industry needs (a bracket or a sub-bracket, and a field's two-letter id).
create table industry_field_needs (
  industry text not null check (industry ~ '^[a-z][a-z0-9.-]{1,60}$'),
  field_id text not null check (field_id ~ '^[A-Z]{2}$'),
  weight numeric(5, 2) not null default 1 check (weight between 0 and 10),
  why text not null default '' check (char_length(why) <= 160),
  source text not null default 'hand' check (source in ('hand', 'receipts', 'operator')),
  updated_at timestamptz not null default now(),
  primary key (industry, field_id)
);
create index industry_field_needs_field_idx on industry_field_needs (field_id);

-- Same customers, different products: partners who can send each other customers (a gym and a physio). Stored once, a < b.
create table complement_pairs (
  a text not null check (a ~ '^[a-z][a-z0-9.-]{1,60}$'),
  b text not null check (b ~ '^[a-z][a-z0-9.-]{1,60}$'),
  weight numeric(5, 2) not null default 1 check (weight between 0 and 10),
  why text not null default '' check (char_length(why) <= 160),
  source text not null default 'hand' check (source in ('hand', 'operator')),
  updated_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);

-- One link: who helps whom (from → to; `mutual` when it runs both ways), why (up to three reasons in plain words, strongest first) and how
-- strong (0-100). An introduction is seen by the member it is for (`for_company_id`); one that runs through someone names them in
-- `via_company_id`. A link that comes from someone's private project is that company's alone (`private_to_company_id`) until it reveals it.
create table synergy_links (
  id uuid primary key,
  key text not null unique check (char_length(key) <= 200),
  kind text not null check (kind in ('supply', 'skills', 'complement', 'money', 'people', 'intro', 'shared')),
  role text null check (role in ('cofounder', 'mentor', 'collaborator')),
  from_company_id uuid not null references companies(id) on delete cascade,
  to_company_id uuid not null references companies(id) on delete cascade,
  from_person_id uuid null references persons(id) on delete cascade,
  to_person_id uuid null references persons(id) on delete cascade,
  via_company_id uuid null references companies(id) on delete cascade,
  for_company_id uuid null references companies(id) on delete cascade,
  mutual boolean not null default false,
  strength integer not null check (strength between 0 and 100),
  reasons jsonb not null default '[]' check (jsonb_typeof(reasons) = 'array' and jsonb_array_length(reasons) <= 3),
  -- the two already know each other: worked together, vouched, recommended, share a society, or one added the other
  known boolean not null default false,
  field_id text null,
  industry_id text null,
  source_type text null check (source_type in ('job', 'plan', 'idea', 'raise', 'card', 'offer', 'profile')),
  source_id uuid null,
  private_to_company_id uuid null references companies(id) on delete cascade,
  revealed_at timestamptz null,
  -- what came of it since it was found: an introduction, a paid job or a deal; such links count more next time
  led_to text[] not null default '{}' check (led_to <@ array['intro', 'paid_job', 'deal']::text[]),
  first_seen_at timestamptz not null default now(),
  computed_at timestamptz not null default now(),
  notified_at timestamptz null,
  demo boolean not null default false,
  check (from_company_id <> to_company_id),
  check (kind <> 'intro' or for_company_id is not null),
  check (kind <> 'people' or role is not null)
);
create index synergy_links_from_idx on synergy_links (from_company_id, strength desc);
create index synergy_links_to_idx on synergy_links (to_company_id, strength desc);
create index synergy_links_for_idx on synergy_links (for_company_id, strength desc) where for_company_id is not null;
create index synergy_links_new_idx on synergy_links (first_seen_at desc);

-- Useful or not, from the member who saw it. A link marked not useful is not shown to them again; marks teach each kind of link its weight.
create table synergy_feedback (
  link_key text not null check (char_length(link_key) <= 200),
  company_id uuid not null references companies(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  kind text not null check (kind in ('supply', 'skills', 'complement', 'money', 'people', 'intro', 'shared')),
  verdict text not null check (verdict in ('useful', 'not_useful')),
  created_at timestamptz not null default now(),
  primary key (link_key, company_id)
);

-- Someone a member added (item 93.1): on Pantara (their company, and the person when known), or by name, email or a link with an invite
-- sent to the email. `met_at` is the member's own note.
create table synergy_added (
  id uuid primary key,
  owner_company_id uuid not null references companies(id) on delete cascade,
  owner_person_id uuid not null references persons(id) on delete cascade,
  added_company_id uuid null references companies(id) on delete cascade,
  added_person_id uuid null references persons(id) on delete cascade,
  name text null check (name is null or char_length(name) between 1 and 120),
  email text null check (email is null or (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  link text null check (link is null or (char_length(link) between 8 and 300 and link ~ '^https?://')),
  met_at text null check (met_at is null or char_length(met_at) between 1 and 200),
  invited_at timestamptz null,
  claimed_at timestamptz null,
  created_at timestamptz not null default now(),
  removed_at timestamptz null,
  check (added_company_id is not null or name is not null),
  check (added_company_id is null or added_company_id <> owner_company_id)
);
create unique index synergy_added_company_once on synergy_added (owner_company_id, added_company_id) where added_company_id is not null and removed_at is null;
create unique index synergy_added_email_once on synergy_added (owner_company_id, lower(email)) where email is not null and removed_at is null;
create index synergy_added_owner_idx on synergy_added (owner_company_id, created_at desc);
create index synergy_added_email_idx on synergy_added (lower(email)) where email is not null and added_company_id is null;

-- A job posted in a society: the members with a strong link saw it first, and the poster sees who they are (item 93.4).
create table synergy_first_looks (
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  link_key text not null check (char_length(link_key) <= 200),
  strength integer not null check (strength between 0 and 100),
  why text not null check (char_length(why) <= 200),
  created_at timestamptz not null default now(),
  primary key (job_id, company_id)
);
