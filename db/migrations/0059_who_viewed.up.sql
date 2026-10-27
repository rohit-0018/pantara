-- 0059_who_viewed · Week 3 close, Lane C (2026-10-26): who viewed you and browsing privately (Pantara-Plans.pdf p2 "BEING SEEN", p4 "Browsing privately").
-- The Plans override SPEC l.110: a view keeps who opened the record (person and company) and how they chose to show at that moment.
-- Views are deleted after 365 days (core.sweep).
alter table record_views add column viewer_person_id uuid null references persons(id) on delete set null,
  add column viewer_company_id uuid null references companies(id) on delete set null,
  add column viewer_mode text null check (viewer_mode in ('visible', 'partly', 'private'));
create index record_views_viewer_idx on record_views (viewer_person_id, at desc) where viewer_person_id is not null;
create index record_views_at_idx on record_views (at);

alter table persons add column browse_mode text not null default 'visible' check (browse_mode in ('visible', 'partly', 'private'));

-- Who viewed: Free the count only, Operator profiles 30 days, House 365 days and still while browsing privately.
update plans set features = features || '{"views_days": 0, "browse_private": false, "views_while_private": false}'::jsonb where code = 'standard';
update plans set features = features || '{"views_days": 30, "browse_private": true, "views_while_private": false}'::jsonb where code = 'operator';
update plans set features = features || '{"views_days": 365, "browse_private": true, "views_while_private": true}'::jsonb where code = 'house';
