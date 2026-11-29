-- 0119_venture_briefs · the venture brief (client, 2026-11-29): one living document per project — what it is, audience, positioning,
-- brand name and voice, decisions made — written by the owner or started from the project, kept up to date by Pantara AI through
-- proposals the owner accepts or dismisses. Private to the project's company; a company holding one of the project's jobs reads only
-- the sections the owner shares with hired workers (design/39).
create table venture_briefs (
  project_id uuid primary key references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  what text null check (char_length(what) <= 1500),
  audience text null check (char_length(audience) <= 1500),
  positioning text null check (char_length(positioning) <= 1500),
  brand_name text null check (char_length(brand_name) <= 120),
  voice text null check (char_length(voice) <= 800),
  decisions jsonb not null default '[]' check (jsonb_typeof(decisions) = 'array' and jsonb_array_length(decisions) <= 30),
  shared text[] not null default '{what,audience,positioning,brand_name,voice,links}'
    check (shared <@ array['what', 'audience', 'positioning', 'brand_name', 'voice', 'decisions', 'links']),
  updated_by uuid null references persons(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table venture_brief_proposals (
  id uuid primary key,
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  section text not null check (section in ('what', 'audience', 'positioning', 'brand_name', 'voice', 'decision')),
  body text not null check (char_length(body) between 1 and 1500),
  why text null check (char_length(why) <= 300),
  source text not null check (source in ('studio', 'ai_work')),
  source_id uuid null,
  state text not null default 'proposed' check (state in ('proposed', 'accepted', 'dismissed')),
  proposed_by uuid null references persons(id) on delete set null,
  decided_by uuid null references persons(id) on delete set null,
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create index venture_brief_proposals_open on venture_brief_proposals (project_id, created_at) where state = 'proposed';
-- the same words for the same section are proposed once while waiting
create unique index venture_brief_proposals_once on venture_brief_proposals (project_id, section, md5(body)) where state = 'proposed';
