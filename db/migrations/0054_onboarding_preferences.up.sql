-- 0054_onboarding_preferences · What a person came for at sign-up, one row merged step by step (Kirill 2026-10-21, stages 2, 4, 5).
create table onboarding_preferences (
  person_id uuid primary key references persons(id) on delete cascade,
  intents text[] not null default '{}' check (intents <@ array['need', 'do', 'fund', 'people', 'other']::text[]),
  intent_note text null check (char_length(intent_note) <= 300),
  intent_other text null check (char_length(intent_other) <= 160),
  sectors text[] not null default '{}',
  subsectors text[] not null default '{}',
  fund_stages text[] not null default '{}',
  fund_industries text[] not null default '{}',
  need_note text null check (char_length(need_note) <= 300),
  min_job_minor bigint null check (min_job_minor >= 0),
  min_job_currency text null,
  accept_kinds text[] not null default '{}',
  cheque_band text null,
  updated_at timestamptz not null default now()
);
