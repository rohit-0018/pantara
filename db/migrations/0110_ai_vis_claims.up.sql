-- 0110_ai_vis_claims · what AI says about the business (GEO spec §21): the claims an answer makes about it (price, quality, opening hours…),
-- each with its quote and how it stands against the facts the business wrote down (accurate, outdated, incorrect, unsupported, subjective,
-- cannot_verify). The fact sheet lives on the brand project; claims are kept per answer and classifier, never rewritten (§33).
alter table ai_vis_projects add column facts text null check (facts is null or length(facts) <= 4000);
create table ai_vis_claims (
  id uuid primary key,
  observation_id uuid not null references ai_vis_observations(id) on delete cascade,
  classifier text not null,
  topic text not null check (topic in ('price', 'quality', 'reliability', 'service', 'features', 'availability', 'location', 'hours', 'sustainability', 'safety', 'specs', 'positioning', 'other')),
  claim text not null check (length(claim) between 1 and 300),
  evidence text not null check (length(evidence) between 1 and 400),
  accuracy text not null check (accuracy in ('accurate', 'outdated', 'incomplete', 'incorrect', 'unsupported', 'subjective', 'cannot_verify')),
  valid boolean not null,
  created_at timestamptz not null default now()
);
create index ai_vis_claims_observation on ai_vis_claims (observation_id);
