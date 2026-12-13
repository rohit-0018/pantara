-- 0140_x_connections · client 2026-12-13: the Studio reads a member's X (posts that mention them, their own, their timeline, search, and
-- their direct messages) and drafts posts and messages they send themselves. One X account per person, connected with X's OAuth 2.0 and
-- PKCE; both tokens are sealed with APP_KEY (core/secret encrypt), `reconnect` once X refuses the refresh. Nothing X sends is kept.
create table x_connections (
  id uuid primary key,
  person_id uuid not null unique references persons(id) on delete cascade,
  x_user_id text not null check (x_user_id ~ '^[0-9]{1,25}$'),
  username text not null check (length(username) between 1 and 50),
  name text not null check (length(name) <= 100),
  scopes text not null,
  access_enc text not null,
  refresh_enc text null,
  expires_at timestamptz not null,
  state text not null default 'live' check (state in ('live', 'reconnect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table connector_prefs drop constraint connector_prefs_app_check;
alter table connector_prefs add constraint connector_prefs_app_check check (app in ('gmail', 'telegram', 'x'));
