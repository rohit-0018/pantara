-- 0081_competitions · client call 2026-11-07 (20:25): "say I want to find the best developer on Pantara and I put up a prize pool of £10,000:
-- that is a competition brick. People submit their work and the winner, chosen as the creator of the brick decides, gets the award. The same
-- financial infrastructure as everything else: we take the fee and the money gets released." A competition is a job whose prize is paid in
-- when it is posted (hold on_post); companies enter until its deadline; the poster picks one entry, which makes that company the holder with
-- the work delivered and the poster's side confirmed; the winner confirms and the prize is released, as any job settles.
alter table jobs add column kind text not null default 'job' check (kind in ('job', 'competition'));
create table competition_entries (
  id uuid primary key,
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id),
  person_id uuid null references persons(id) on delete set null,
  body text not null,
  link text null,
  state text not null default 'in' check (state in ('in', 'won', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, company_id)
);
create index competition_entries_job_idx on competition_entries (job_id, state);
