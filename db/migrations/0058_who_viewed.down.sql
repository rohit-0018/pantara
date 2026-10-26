-- 0058_who_viewed · reverse: views are a kind and a country again, nobody browses privately.
update plans set features = features - 'views_days' - 'browse_private' - 'views_while_private' where code in ('standard', 'operator', 'house');
alter table persons drop column browse_mode;
drop index record_views_at_idx;
drop index record_views_viewer_idx;
alter table record_views drop column viewer_mode, drop column viewer_company_id, drop column viewer_person_id;
