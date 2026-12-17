-- 0162_ready_jobs · Checklist 52-54 and 59 (design/53-ready-jobs.md): every job reaches a person ready to work, the owner confirms the
-- terms before it is posted, and Pantara AI buys work: it shortlists those who asked with its reasons, approves one within the owner's
-- limits, chases progress, checks the delivery and releases payment, and delivered work left unanswered for 3 days is approved.

-- how success is measured, as the owner confirmed it ("40 bookings a month"); a dispute is judged on these with the checklist
alter table jobs add column measures jsonb not null default '[]';
-- what the worker needs access to, each line given or not: [{ "what": text, "connector": "google" | "x" | null, "given": bool }].
-- null: never set (the readiness check suggests the lines from the job's words); [] : nothing is needed
alter table jobs add column access jsonb null;

-- The owner's tick before a job is posted: who, when, and exactly what they read (the terms and their version). A dispute is judged on
-- what is written here. kind 'post': ticked on the confirm sheet for this job. kind 'rule': ticked when a Rule was set to start work by
-- itself; a job that Rule posts carries a 'post' row whose via_id is that confirmation, so the link is kept.
create table terms_confirmations (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  kind text not null check (kind in ('post', 'rule')),
  job_id uuid null references jobs(id) on delete cascade,
  rule_id uuid null references project_rules(id) on delete set null,
  via_id uuid null references terms_confirmations(id) on delete set null,
  by_person_id uuid not null references persons(id),
  terms jsonb not null,
  version text not null check (length(version) between 8 and 64),
  at timestamptz not null default now(),
  check (kind <> 'post' or job_id is not null)
);
create index terms_confirmations_job_idx on terms_confirmations (job_id) where job_id is not null;
create index terms_confirmations_rule_idx on terms_confirmations (rule_id, at desc) where rule_id is not null;

-- Pantara AI's shortlist of the companies that asked to take a job, best first, each with the reasons it gives. Rewritten whenever an ask
-- comes in, is withdrawn or is decided (jobs/events.ts), so it is always the asks standing now.
create table job_shortlists (
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  offer_id uuid not null references counter_offers(id) on delete cascade,
  rank integer not null check (rank >= 1),
  points integer not null,
  reasons jsonb not null default '[]',
  at timestamptz not null default now(),
  primary key (job_id, company_id)
);

-- a confirmation nobody pressed: 'no_answer' (delivered work left unanswered for 3 days, the fee rules), 'checks_passed' (Pantara AI
-- checked the delivery and released it within the owner's limits)
alter table confirmations add column automatic text null check (automatic in ('no_answer', 'checks_passed'));
