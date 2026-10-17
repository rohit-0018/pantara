-- 0023_audit_immutable · SPEC §Administration · U5 "Every administrative action writes an immutable audit row". 0001 revoked update and
-- delete from a role named pantara_app, which a host connecting as the database owner never uses (review 2026-10-17 D7); a trigger
-- refuses both for every role but a superuser who disables it on purpose.
create or replace function admin_actions_immutable() returns trigger language plpgsql as $$
begin
  raise exception 'audit rows are never edited or deleted' using errcode = 'insufficient_privilege', constraint = 'admin_actions_immutable';
end $$;
create trigger admin_actions_immutable before update or delete on admin_actions for each row execute function admin_actions_immutable();
