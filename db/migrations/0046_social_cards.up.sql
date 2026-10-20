-- 0046_social_cards · the social side of a person (client call 2026-10-19, items 12–17): what they do outside work, the causes and charities
-- they back, their sustainability goals. One card per person. It starts unposted (posted_at null: only its owner sees it) and each item
-- carries who may read it: 'anyone' (the public record page), 'members' (signed in to Pantara) or 'me'. Nothing here touches the score.
create table social_cards (
  person_id uuid primary key references persons(id) on delete cascade,
  line text null check (length(line) <= 160),
  hobbies text[] not null default '{}' check (cardinality(hobbies) <= 12),
  causes text[] not null default '{}' check (cardinality(causes) <= 12),
  charities text[] not null default '{}' check (cardinality(charities) <= 12),
  goals text[] not null default '{}' check (cardinality(goals) <= 12),
  place text null check (length(place) <= 120),
  shown jsonb not null default '{}',
  posted_at timestamptz null,
  updated_at timestamptz not null default now()
);
