-- 0010_notification_product · reverse of 0010_notification_product.up.sql
alter table notifications drop column if exists in_product;
