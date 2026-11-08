drop table if exists project_collaborators;
alter table projects drop column if exists existing_business, drop column if exists business_context, drop column if exists reference_links;
