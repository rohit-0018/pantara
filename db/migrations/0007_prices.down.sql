-- 0007_prices · reverse of 0007_prices.up.sql (schema only)
drop table if exists visibility_scans;
delete from plans where code in ('operator', 'house');
alter table plans drop column if exists caps;
drop table if exists subscriptions;
drop table if exists price_stats_daily;
drop table if exists price_alerts;
drop table if exists price_views;
