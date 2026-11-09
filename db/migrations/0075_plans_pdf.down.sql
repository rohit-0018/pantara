alter table subscriptions drop column months;
update plans set monthly_minor = 4800, credits_monthly = 2000, features = features || '{"seo_scan": true}'::jsonb where code = 'operator';
update plans set monthly_minor = 32000, credits_monthly = 12000 where code = 'house';
update plans set credits_monthly = 360 where code = 'standard';
alter table plans drop column credits_once;
alter table plans drop column six_months_minor;
