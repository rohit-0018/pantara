alter table projects drop column if exists closed_by, drop column if exists closed_at;
drop table if exists project_comments;
drop table if exists project_job_suggestions;
drop table if exists project_brick_hands;
alter table project_members drop column if exists sections;
drop table if exists project_roles;
drop table if exists work_offers;
drop table if exists work_cards;
alter table social_cards
  drop column if exists drafted_at, drop column if exists answered, drop column if exists asked_at, drop column if exists investments,
  drop column if exists cofounding, drop column if exists places, drop column if exists sports, drop column if exists work_roles,
  drop column if exists setting, drop column if exists risk, drop column if exists pace, drop column if exists would_move,
  drop column if exists commit_currency, drop column if exists commit_money_minor, drop column if exists commit_from,
  drop column if exists commit_hours, drop column if exists offer, drop column if exists join_something, drop column if exists building,
  drop column if exists intro_to, drop column if exists looking_for;
