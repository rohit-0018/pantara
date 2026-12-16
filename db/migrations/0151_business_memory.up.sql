-- Checklist 26: the business memory. What the founder said about where the business is, the money they have, the time they have and how
-- hands-off they want to be, in their own words, one row per fact and company; a later saying replaces an earlier one. Read by every
-- Studio turn and handed to the cut as answers.
create table business_memory (
  company_id uuid not null references companies(id),
  kind text not null check (kind in ('place', 'money', 'time', 'handsOff')),
  value text not null check (length(value) between 1 and 120),
  said text not null check (length(said) between 1 and 220),
  person_id uuid not null references persons(id),
  thread_id uuid references assistant_threads(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (company_id, kind)
);
