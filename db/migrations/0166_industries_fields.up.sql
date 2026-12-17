-- 0166_industries_fields · Industries and fields of work as two lists of data (client checklist, Part 6 items 73-77), and the sign-up's new
-- questions (items 80-81). design/57-industries-fields.md.
--
-- Fields of work: `fields` stays the table every job, type, template, vouch, post, price and rule points at, so no foreign key moves. Its
-- rows gain a bracket (field_brackets, 13) and today's rows become sub-brackets under their own ids; Capital and Introductions are retired
-- (kept as rows, never offered as work). The rows themselves are seeded by seed:system (ADR-006), which runs on every release.
create table field_brackets (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,30}$'),
  name text not null unique check (char_length(name) between 2 and 80),
  gloss text not null default '',
  position int not null default 0,
  hue_solid text not null,
  hue_room text not null,
  hue_deep text not null
);
alter table fields add column bracket_id text null references field_brackets(id);
alter table fields add column retired_to text null check (retired_to in ('capital', 'synergy'));
alter table fields add column retired_at timestamptz null;
create index fields_bracket_idx on fields (bracket_id, position);

-- Industries: 20 brackets, their sub-brackets, and the official activity codes each covers (prefixes, longest wins).
create table industry_brackets (
  id text primary key check (id ~ '^[a-z][a-z0-9-]{1,30}$'),
  name text not null unique check (char_length(name) between 2 and 80),
  position int not null default 0
);
create table industries (
  id text primary key check (id ~ '^[a-z][a-z0-9.-]{1,60}$'),
  bracket_id text not null references industry_brackets(id),
  name text not null check (char_length(name) between 2 and 80),
  position int not null default 0,
  sic text[] not null default '{}',
  nace text[] not null default '{}',
  naics text[] not null default '{}',
  licence_kind text null,
  -- added by an operator from members' own words (industry_proposals), not by the seed
  proposed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (bracket_id, name)
);
create index industries_bracket_idx on industries (bracket_id, position);

-- A company's industry: one main sub-bracket and up to two more (item 74.3). `source`: picked by the company, filled from its registered
-- codes, or filed by Pantara AI from its own words.
create table company_industries (
  company_id uuid not null references companies(id) on delete cascade,
  industry_id text not null references industries(id),
  main boolean not null default false,
  source text not null default 'picked' check (source in ('picked', 'register', 'filed')),
  created_at timestamptz not null default now(),
  primary key (company_id, industry_id)
);
create unique index company_industries_one_main on company_industries (company_id) where main;
create index company_industries_industry_idx on company_industries (industry_id);
create or replace function company_industries_at_most_three() returns trigger language plpgsql as $$
begin
  if (select count(*) from company_industries where company_id = new.company_id) > 3 then
    raise exception 'a company has one main industry and up to two more' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create constraint trigger company_industries_three after insert or update on company_industries
  deferrable initially deferred for each row execute function company_industries_at_most_three();

-- The activity codes a company is registered under, read from the register or typed by the company (item 74.2).
create table company_activity_codes (
  company_id uuid not null references companies(id) on delete cascade,
  scheme text not null check (scheme in ('sic', 'nace', 'naics')),
  code text not null check (code ~ '^[0-9][0-9.]{1,7}$'),
  source text not null check (source in ('register', 'said')),
  read_at timestamptz not null default now(),
  primary key (company_id, scheme, code)
);

-- "Something else": a company's own few words, filed by Pantara AI under the nearest sub-bracket (item 74.4).
create table industry_notes (
  company_id uuid primary key references companies(id) on delete cascade,
  words text not null check (char_length(words) between 2 and 80),
  words_key text not null check (char_length(words_key) between 1 and 80),
  filed_to text null references industries(id),
  filed_by text not null default 'rules' check (filed_by in ('rules', 'engine')),
  created_at timestamptz not null default now()
);
create index industry_notes_key_idx on industry_notes (words_key);

-- When enough companies write the same words, they become a proposed new sub-bracket an operator accepts or declines.
create table industry_proposals (
  id uuid primary key,
  words_key text not null unique,
  words text not null check (char_length(words) between 2 and 80),
  nearest_id text null references industries(id),
  companies int not null default 0 check (companies >= 0),
  state text not null default 'waiting' check (state in ('waiting', 'accepted', 'declined')),
  industry_id text null references industries(id),
  decided_by uuid null references persons(id) on delete set null,
  decided_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Studio templates and their example cards are tagged by sub-bracket, or by a whole bracket (item 74.5); written for the UK first.
alter table cut_templates add column industry_tags text[] not null default '{}';
alter table cut_templates add column country text not null default 'GB' check (country ~ '^[A-Z]{2}$');

-- Sign-up (item 80): "Start or grow a business" joins the reasons; owners give their industry and a monthly budget for outside work.
alter table onboarding_preferences drop constraint if exists onboarding_preferences_intents_check;
alter table onboarding_preferences add constraint onboarding_preferences_intents_check check (intents <@ array['need', 'grow', 'do', 'fund', 'people', 'other']::text[]);
alter table onboarding_preferences add column industries text[] not null default '{}';
alter table onboarding_preferences add column industry_other text null check (char_length(industry_other) <= 80);
alter table onboarding_preferences add column monthly_budget_minor bigint null check (monthly_budget_minor >= 0);
alter table onboarding_preferences add column monthly_budget_currency text null;

-- A person's links (item 80.5): their website, X, GitHub, Instagram and LinkedIn addresses. Pantara AI reads the public pages, never
-- LinkedIn's, and drafts the work card from them.
create table person_links (
  person_id uuid not null references persons(id) on delete cascade,
  kind text not null check (kind in ('website', 'x', 'github', 'instagram', 'linkedin')),
  url text not null check (char_length(url) between 8 and 300),
  read_at timestamptz null,
  read_problem text null check (char_length(read_problem) <= 300),
  created_at timestamptz not null default now(),
  primary key (person_id, kind)
);

-- What was drafted from them (item 81): every line arrives marked "Said by them", with who could confirm it; the person keeps or drops it.
create table imported_lines (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  part text not null check (part in ('headline', 'bio')),
  body text not null check (char_length(body) between 1 and 600),
  source_kind text not null check (source_kind in ('website', 'x', 'github', 'instagram', 'linkedin')),
  source_url text not null check (char_length(source_url) <= 300),
  said_by_them boolean not null default true,
  confirm_hint text null check (char_length(confirm_hint) <= 200),
  state text not null default 'suggested' check (state in ('suggested', 'kept', 'dropped')),
  created_at timestamptz not null default now(),
  decided_at timestamptz null
);
create index imported_lines_person_idx on imported_lines (person_id, state);
-- the work card's own lines say where they came from once kept
alter table persons add column headline_said_by text null check (headline_said_by in ('website', 'x', 'github', 'instagram', 'linkedin'));
alter table persons add column bio_said_by text null check (bio_said_by in ('website', 'x', 'github', 'instagram', 'linkedin'));
-- the photo LinkedIn's sign-in gave, served through Pantara's own signed address (api/photo), beside the drawn designs (0112)
alter table persons drop constraint if exists persons_picture_check;
alter table persons add constraint persons_picture_check check (picture is null or picture ~ '^(default:[0-7]|house:[0-5]|race:(Iron|Verdigris|Gold)|photo:/api/photo\?u=[A-Za-z0-9%._~-]+&s=[A-Za-z0-9_-]{8,128})$' and length(picture) <= 1800); -- Postgres allows a repetition count up to 255, so the length is its own check
