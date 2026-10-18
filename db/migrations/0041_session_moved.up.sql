-- 27 P-2: a device moved off a company it was acting as (its person was removed or left) remembers which, so its next page says so.
alter table sessions add column moved_from_company_id uuid null references companies(id) on delete set null;
