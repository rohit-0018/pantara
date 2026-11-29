-- 0118_raise_pipeline · an investor's own deal pipeline (Capital Tab: "notes, a watch list and a deal pipeline for their own use"; Investor:
-- a basic watch list (saved jobs); Investor Pro: notes, stages, reminders). One row per company per raise, read only by that company.
create table raise_pipeline (
  company_id uuid not null references companies(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  stage text not null default 'watching' check (stage in ('watching', 'talking', 'diligence', 'backed', 'passed')),
  note text not null default '' check (char_length(note) <= 4000),
  remind_on date null,
  reminded_at timestamptz null,
  updated_by uuid not null references persons(id),
  updated_at timestamptz not null default now(),
  primary key (company_id, job_id)
);
create index raise_pipeline_remind on raise_pipeline (remind_on) where remind_on is not null and reminded_at is null;
