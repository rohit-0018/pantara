-- 0023_audit_immutable · reverse of 0023_audit_immutable.up.sql
drop trigger if exists admin_actions_immutable on admin_actions;
drop function if exists admin_actions_immutable();
