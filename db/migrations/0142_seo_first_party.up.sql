-- 0142_seo_first_party · GEO spec §9.6 and §26 (docs/GEO_AI_Visibility_Builder_Specification.docx): first-party outcome data beside the
-- simulated AI answers, never merged into them. A company's Google account, connected once by someone who may edit the company, gives
-- read-only Search Console (Google's own generative AI performance: AI Overviews and AI Mode) and GA4 (sessions that came from AI
-- assistants). Everything here is the company's; the person who connected it is kept so the export and the page can name them.

-- the company's Google read grant: tokens sealed with APP_KEY, the Search Console site and GA4 property chosen, and the last sync
create table seo_google_links (
  id uuid primary key,
  company_id uuid not null unique references companies(id) on delete cascade,
  person_id uuid references persons(id) on delete set null,
  email text not null check (length(email) <= 320),
  scopes text not null check (length(scopes) <= 2000),
  access_enc text not null,
  refresh_enc text,
  expires_at timestamptz not null,
  state text not null default 'live' check (state in ('live', 'reconnect')),
  gsc_site text check (length(gsc_site) <= 500),
  ga4_property text check (ga4_property ~ '^properties/[0-9]{1,30}$'),
  ga4_name text check (length(ga4_name) <= 200),
  synced_at timestamptz,
  sync_says text check (length(sync_says) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- one row per day and breakdown, as Google returned it; a sync replaces its window, so a day Google revises is read again
--   google_ai   Search Console, generative AI features only (scope generativeAi): impressions and clicks by page, country, device
--   google_all  Search Console, everything (scope overall): daily totals, the denominator for google_ai
--   ai_referral GA4 sessions whose source is an AI assistant: sessions, key events and revenue by landing page
create table seo_first_party (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  dataset text not null check (dataset in ('google_ai', 'google_all', 'ai_referral')),
  day date not null,
  page text not null default '' check (length(page) <= 1000),
  country text not null default '' check (length(country) <= 10),
  device text not null default '' check (length(device) <= 20),
  assistant text not null default '' check (length(assistant) <= 60),
  impressions bigint not null default 0 check (impressions >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  sessions bigint not null default 0 check (sessions >= 0),
  key_events numeric(14, 2) not null default 0 check (key_events >= 0),
  revenue_minor bigint not null default 0,
  currency char(3)
);
create index seo_first_party_day on seo_first_party (company_id, dataset, day);
