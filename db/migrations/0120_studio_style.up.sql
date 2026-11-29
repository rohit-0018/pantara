-- 0120_studio_style · how the Studio writes to this person (client feedback 2026-11-29): plain (every term explained, short sentences, design/34)
-- or operator (dense and exact, for people who know the field). Plain stays the default.
alter table persons add column studio_style text not null default 'plain' check (studio_style in ('plain', 'operator'));
