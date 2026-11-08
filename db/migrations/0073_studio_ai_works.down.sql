-- 0073_studio_ai_works · reverse of 0073_studio_ai_works.up.sql
drop table if exists studio_ai_works;
delete from credit_prices where kind = 'ai_work';
