-- 0141_whatsapp · client 2026-12-12/13: the Studio reads a member's WhatsApp and drafts replies they send. Only a WhatsApp Business number
-- can connect, through Meta's Embedded Signup with Pantara as a Tech Provider (the WhatsApp Business app number stays in use: coexistence).
-- Meta then sends Pantara's webhook the messages of that number. Everything here is the person's, never the company's.

-- the member's number: its WhatsApp Business Account, the number's id Meta sends messages for, and the business token, sealed with APP_KEY
create table whatsapp_connections (
  id uuid primary key,
  person_id uuid not null unique references persons(id) on delete cascade,
  waba_id text not null check (waba_id ~ '^[0-9]{1,30}$'),
  phone_number_id text not null unique check (phone_number_id ~ '^[0-9]{1,30}$'),
  display_phone text not null check (length(display_phone) <= 40),
  name text not null check (length(name) <= 200),
  token_enc text not null,
  state text not null default 'live' check (state in ('live', 'reconnect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- the number's messages from the day it connected, both ways; the text is sealed with APP_KEY and kept 30 days
create table whatsapp_messages (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  contact text not null check (contact ~ '^[0-9]{1,20}$'),
  contact_name text not null check (length(contact_name) <= 200),
  message_id text not null check (length(message_id) between 1 and 200),
  from_me boolean not null,
  text_enc text not null,
  at timestamptz not null,
  unique (person_id, message_id)
);
create index whatsapp_messages_chat on whatsapp_messages (person_id, contact, at desc);
create index whatsapp_messages_at on whatsapp_messages (at);

alter table connector_prefs drop constraint connector_prefs_app_check;
alter table connector_prefs add constraint connector_prefs_app_check check (app in ('gmail', 'telegram', 'x', 'whatsapp'));
