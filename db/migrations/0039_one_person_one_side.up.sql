-- 0039_one_person_one_side · 27 S-4: one person never confirms both sides of the same job, as licences and vouches refuse self-confirmation
-- (0004). A confirmation is refused when the confirming person already confirmed for the other side, or is a current owner or manager of the
-- other side. jobs.confirm refuses first with words; this is the backstop.
create or replace function confirmations_one_side() returns trigger language plpgsql as $$
declare other uuid;
begin
  select case when j.company_id = new.by_company_id then j.holder_company_id else j.company_id end into other from jobs j where j.id = new.job_id;
  if exists (select 1 from confirmations c where c.job_id = new.job_id and c.by_company_id <> new.by_company_id and c.by_person_id = new.by_person_id)
     or exists (select 1 from memberships m where m.person_id = new.by_person_id and m.company_id = other and m.removed_at is null and m.role in ('owner', 'manager')) then
    raise exception 'one person cannot confirm both sides of a job' using errcode = 'check_violation', constraint = 'confirmations_one_side';
  end if;
  return new;
end $$;
create trigger confirmations_one_side before insert on confirmations for each row execute function confirmations_one_side();
