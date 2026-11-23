-- The existing-business step of a new project: type, monthly revenue band, website, goal, and the optional team, audience and tools (client call 2026-11-07, 01:37 and 10:15).
alter table projects add column business_profile jsonb;
