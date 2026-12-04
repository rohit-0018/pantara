-- 0125_google_connections · client chat 2026-12-02 (Notion-style integrations): one Google account a person connects to the Studio for Gmail and
-- Drive. The person's, never the company's. Both tokens are sealed with APP_KEY (core/secret encrypt); `reconnect` once Google refuses the refresh.
create table google_connections (
  id uuid primary key,
  person_id uuid not null unique references persons(id) on delete cascade,
  subject text not null check (length(subject) between 1 and 255),
  email citext not null,
  scopes text not null,
  access_enc text not null,
  refresh_enc text null,
  expires_at timestamptz not null,
  state text not null default 'live' check (state in ('live', 'reconnect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
