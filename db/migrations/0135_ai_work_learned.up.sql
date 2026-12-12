-- The changes a business asked for on earlier pieces that Pantara AI applied when it made this one (client call 2026-12-07: learning from
-- people's corrections). Kept so the piece can say what it learned from; null when it learned from none.
alter table studio_ai_works add column learned text[] null check (cardinality(learned) <= 8);
