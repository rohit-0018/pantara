-- 0010_notification_product · a notice can be mail-only: the row exists for the digest and the record, not for the list.
alter table notifications add column in_product boolean not null default true;
