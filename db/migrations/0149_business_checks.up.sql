-- Checklist 25: a business check, the first session's free look at a business that already runs: its website (a visibility scan), its
-- Google listing and reviews (Places), and whether AI answers name it (an AI answers run). The first one a company asks for is free.
create table business_checks (
  id uuid primary key,
  company_id uuid not null references companies(id),
  requested_by uuid not null references persons(id),
  site text not null,
  free boolean not null default false,
  scan_id uuid references visibility_scans(id),
  ai_run_id uuid references ai_vis_runs(id),
  ai_note text,
  google_state text not null default 'queued' check (google_state in ('queued', 'done', 'no-key', 'not-found', 'failed')),
  google jsonb,
  google_at timestamptz,
  created_at timestamptz not null default now()
);
create index business_checks_company_idx on business_checks (company_id, created_at desc);

-- a free run is asked at no credits, and nothing comes back when an answer fails
alter table ai_vis_runs add column free boolean not null default false;
