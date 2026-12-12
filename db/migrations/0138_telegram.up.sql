-- 0138_telegram · client 2026-12-12: the Studio reads a member's connected apps and drafts what it would send, Telegram first. A member links
-- their Telegram account to Pantara's bot with a one-time code (/start <code>), then adds the bot under Telegram Business → Chatbots;
-- Telegram then sends the bot the messages of the chats the member allowed. Everything here is the person's, never the company's.

-- who a Telegram account is on Pantara: the code is stored hashed and spent on use
create table telegram_links (
  id uuid primary key,
  person_id uuid not null unique references persons(id) on delete cascade,
  code_hash text null unique,
  code_expires_at timestamptz null,
  tg_user_id bigint null unique,
  tg_name text null check (tg_name is null or length(tg_name) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- the business connection Telegram reports for a Telegram account, kept apart from the link so either may arrive first
create table telegram_business (
  tg_user_id bigint primary key,
  connection_id text not null unique check (length(connection_id) between 1 and 200),
  can_reply boolean not null default false,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

-- the messages of the chats the member allowed, from the day they connected; the text is sealed with APP_KEY and kept 30 days
create table telegram_messages (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  chat_id bigint not null,
  chat_name text not null check (length(chat_name) <= 200),
  message_id bigint not null,
  from_name text not null check (length(from_name) <= 200),
  from_me boolean not null,
  text_enc text not null,
  at timestamptz not null,
  unique (person_id, chat_id, message_id)
);
create index telegram_messages_chat on telegram_messages (person_id, chat_id, at desc);
create index telegram_messages_at on telegram_messages (at);
