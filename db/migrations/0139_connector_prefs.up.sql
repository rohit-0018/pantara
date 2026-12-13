-- 0139_connector_prefs · client 2026-12-12: connectors work as they do in Claude. Each member sets, per app, whether the Studio uses it in
-- chats and whether it reads without asking or asks first; "Allow in this chat" is kept on the conversation. Sending always waits for the
-- member's press on a draft card, whatever is set here.
create table connector_prefs (
  person_id uuid not null references persons(id) on delete cascade,
  app text not null check (app in ('gmail', 'telegram')),
  enabled boolean not null default true,
  reads text not null default 'auto' check (reads in ('auto', 'ask')),
  updated_at timestamptz not null default now(),
  primary key (person_id, app)
);

alter table assistant_threads add column connectors_allowed text[] not null default '{}';
