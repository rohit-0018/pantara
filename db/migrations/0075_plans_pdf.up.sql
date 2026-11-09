-- 0075_plans_pdf · Pantara-Plans.pdf (Kirill, 2026-10-26; DEVIATIONS 2026-11-09): Free £0 with 50 AI credits once, to try; Operator £49 a month
-- or £269 for six months with 1,000 credits a month; House £199 a month or £1,099 for six months with 5,000. SEO & GEO is House only. The
-- caps were set by 0065 and 0061 and stay. A six-month plan is one payment for six months (182 days), with each month's credits granted as
-- the month comes; there is still no auto-renew (DEVIATIONS row 29).
alter table plans add column six_months_minor bigint null check (six_months_minor is null or six_months_minor > 0);
alter table plans add column credits_once integer not null default 0 check (credits_once >= 0);
update plans set monthly_minor = 0, six_months_minor = null, credits_monthly = 0, credits_once = 50,
  features = features || '{"seo_scan": false}'::jsonb where code = 'standard';
update plans set monthly_minor = 4900, six_months_minor = 26900, credits_monthly = 1000, credits_once = 0,
  features = features || '{"seo_scan": false}'::jsonb where code = 'operator';
update plans set monthly_minor = 19900, six_months_minor = 109900, credits_monthly = 5000, credits_once = 0,
  features = features || '{"seo_scan": true}'::jsonb where code = 'house';
alter table subscriptions add column months integer not null default 1 check (months in (1, 6));
