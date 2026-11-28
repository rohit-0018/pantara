-- 0106_ai_vis_assessments · the classifier's reading of an AI answer for each tracked brand (GEO spec §14, §15.14, §32-33): named or not,
-- recommendation rank and strength, brand tone and recommendation tone, the evidence quote, and whether it passed validation (layer 3:
-- the quote must be in the answer, tone only where named, a rank within the brands ranked). Versioned; a new classifier writes new rows,
-- never rewrites old ones (§33).
create table ai_vis_assessments (
  observation_id uuid not null references ai_vis_observations(id) on delete cascade,
  brand_id uuid not null references ai_vis_brands(id) on delete cascade,
  classifier text not null,
  present boolean not null,
  recommendation_rank smallint null check (recommendation_rank between 1 and 50),
  recommendation_strength text not null check (recommendation_strength in ('primary_recommendation', 'strong_recommendation', 'alternative', 'neutral_information', 'caution', 'negative_recommendation', 'not_recommended', 'not_applicable')),
  brand_tone text not null check (brand_tone in ('positive', 'mixed_positive', 'neutral', 'mixed_negative', 'negative', 'not_applicable', 'uncertain')),
  recommendation_tone text not null check (recommendation_tone in ('positive', 'mixed_positive', 'neutral', 'mixed_negative', 'negative', 'not_applicable', 'uncertain')),
  evidence text not null default '' check (length(evidence) <= 400),
  valid boolean not null,
  flags text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (observation_id, brand_id, classifier)
);
