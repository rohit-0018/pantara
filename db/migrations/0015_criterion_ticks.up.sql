-- 0015_criterion_ticks · each side ticks each "done" criterion (SCOPE journey 07 "Both sides tick against the criteria"; the prototype's
-- Figure 6). A side's confirmation ticks every criterion it has not ticked yet; money still moves only on both confirmations.
create table criterion_ticks (
  job_id uuid not null references jobs(id),
  criterion integer not null check (criterion >= 0),
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  at timestamptz not null default now(),
  primary key (job_id, criterion, by_company_id)
);
-- only a party to the job can tick, the same rule (and function) as a confirmation
create trigger criterion_ticks_party before insert on criterion_ticks for each row execute function confirmations_party_only();
-- confirmations made before this table: their side met every criterion
insert into criterion_ticks (job_id, criterion, by_company_id, by_person_id, at)
select c.job_id, g.i, c.by_company_id, c.by_person_id, c.at
from confirmations c join jobs j on j.id = c.job_id
cross join lateral generate_series(0, jsonb_array_length(j.criteria) - 1) as g(i)
where jsonb_array_length(j.criteria) > 0;
