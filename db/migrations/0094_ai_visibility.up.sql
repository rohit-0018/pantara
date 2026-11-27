-- 0094_ai_visibility · AI answers (GEO spec 2026-09-17 §7-17, first slice): the prompts a company asks AI engines, each answer kept raw with
-- its citations and the brands found in it, so every figure on /seo/ai opens the exact answers behind it. API surfaces only, labelled so.
create table ai_vis_brands (
  id uuid primary key,
  company_id uuid not null references companies(id),
  name text not null check (length(name) between 1 and 80),
  is_target boolean not null,
  domains text[] not null default '{}',
  aliases text[] not null default '{}',
  active boolean not null default true, -- a competitor dropped from the list keeps the answers that named it
  created_at timestamptz not null default now()
);
create unique index ai_vis_brands_target on ai_vis_brands (company_id) where is_target and active;
create unique index ai_vis_brands_name on ai_vis_brands (company_id, lower(name));

create table ai_vis_prompts (
  id uuid primary key,
  company_id uuid not null references companies(id),
  provenance text not null check (provenance in ('manual', 'ai_suggested')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index ai_vis_prompts_company on ai_vis_prompts (company_id, created_at);

create table ai_vis_prompt_versions (
  id uuid primary key,
  prompt_id uuid not null references ai_vis_prompts(id) on delete cascade,
  version int not null check (version >= 1),
  text text not null check (length(text) between 3 and 500),
  language text not null default 'en',
  market text null,
  brand_class text not null check (brand_class in ('branded', 'unbranded', 'competitor_branded')),
  created_at timestamptz not null default now(),
  unique (prompt_id, version)
);
-- a version is evidence once asked: it never changes, an edit is the next version (spec §8.4)
create function ai_vis_frozen() returns trigger language plpgsql as $$ begin raise exception 'ai_vis_prompt_versions are immutable'; end $$;
create trigger ai_vis_prompt_versions_frozen before update on ai_vis_prompt_versions for each row execute function ai_vis_frozen();

create table ai_vis_runs (
  id uuid primary key,
  company_id uuid not null references companies(id),
  requested_by uuid not null references persons(id),
  state text not null default 'queued' check (state in ('queued', 'running', 'done', 'partial', 'failed')),
  surfaces text[] not null,
  repeats smallint not null default 1 check (repeats between 1 and 5),
  credits_quoted int not null default 0,
  classifier_version text not null,
  created_at timestamptz not null default now(),
  done_at timestamptz null
);
create index ai_vis_runs_company on ai_vis_runs (company_id, created_at desc);

create table ai_vis_observations (
  id uuid primary key,
  run_id uuid not null references ai_vis_runs(id) on delete cascade,
  company_id uuid not null references companies(id),
  prompt_version_id uuid not null references ai_vis_prompt_versions(id),
  provider text not null,
  model text not null,
  surface_type text not null check (surface_type in ('api', 'consumer_ui', 'first_party_console')),
  surface_name text not null,
  collection_method text not null,
  cites boolean not null,
  repeat_index smallint not null,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed', 'excluded')),
  error_code text null,
  answer_text text null,
  raw jsonb null,
  engine_call_id uuid null references engine_calls(id),
  latency_ms int null,
  started_at timestamptz null,
  completed_at timestamptz null,
  unique (run_id, prompt_version_id, surface_name, repeat_index)
);
create index ai_vis_observations_run on ai_vis_observations (run_id, status);

create table ai_vis_citations (
  observation_id uuid not null references ai_vis_observations(id) on delete cascade,
  role text not null check (role in ('visible_citation', 'retrieved_source')),
  position smallint not null,
  url text not null,
  domain text not null,
  title text null,
  primary key (observation_id, role, position)
);

create table ai_vis_mentions (
  id uuid primary key,
  observation_id uuid not null references ai_vis_observations(id) on delete cascade,
  brand_id uuid not null references ai_vis_brands(id) on delete cascade,
  matched_text text not null,
  start_offset int not null,
  end_offset int not null,
  match_type text not null check (match_type in ('name', 'alias', 'domain')),
  mention_order smallint not null,
  list_rank smallint null,
  classifier_version text not null
);
create index ai_vis_mentions_observation on ai_vis_mentions (observation_id);

insert into credit_prices (kind, credits) values ('ai_visibility', 1) on conflict (kind) do nothing;
