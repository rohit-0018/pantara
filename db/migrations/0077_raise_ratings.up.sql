-- 0077_raise_ratings · Pantara-Capital-Tab.pdf "Ratings": a checked investor who opened a raise rates it recommend / neutral / reject with a
-- comment, one rating per investing company per raise, which it may change. Shown on the raise without the rater's name.
create table raise_ratings (
  job_id uuid not null references jobs(id) on delete cascade,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  verdict text not null check (verdict in ('recommend', 'neutral', 'reject')),
  comment text not null check (char_length(comment) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (job_id, company_id)
);
