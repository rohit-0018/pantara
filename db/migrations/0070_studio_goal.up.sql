-- What a Studio conversation is for, chosen before the first words (client call 2026-11-03): found a business, scale one, or both.
alter table assistant_threads add column goal text check (goal in ('found', 'scale', 'both'));
