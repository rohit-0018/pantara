-- 0085_company_model_keys · client 2026-11-16 (Jamie): one own model key per company, sealed with APP_KEY; only its last four shown.
create table company_model_keys (
  company_id uuid primary key references companies(id) on delete cascade,
  provider text not null check (provider in ('openrouter', 'anthropic')),
  key_enc text not null,
  hint text not null,
  model text not null,
  set_by_person_id uuid null references persons(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
