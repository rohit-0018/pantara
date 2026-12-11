-- Forming a company is not reserved legal work: anyone may file it. Its type sat in Legal, whose jobs only an SRA-licensed company may take,
-- so almost nobody could take one (status report 2026-12-11, B20). The type moves to Other work (as GEN.TAX did); open jobs nobody has
-- taken, plans and drafts already written move with it. Taken and finished jobs keep the field they were agreed in.
update job_types set field_id = 'GN' where code = 'LEG.EW.ENTITY' and exists (select 1 from fields where id = 'GN');
update jobs set field_id = 'GN' where job_type_code = 'LEG.EW.ENTITY' and field_id = 'LE' and state = 'open' and holder_company_id is null and exists (select 1 from fields where id = 'GN');
update studio_plans p set rows = (
  select jsonb_agg(case when r->>'typeCode' = 'LEG.EW.ENTITY' and r->>'fieldId' = 'LE' and r->>'postedJobId' is null then jsonb_set(r, '{fieldId}', '"GN"') else r end order by n)
  from jsonb_array_elements(p.rows) with ordinality as x(r, n))
where jsonb_typeof(p.rows) = 'array' and p.rows @> '[{"typeCode": "LEG.EW.ENTITY", "fieldId": "LE"}]';
update job_drafts set body = jsonb_set(body, '{fieldId}', '"GN"') where body->>'jobTypeCode' = 'LEG.EW.ENTITY' and body->>'fieldId' = 'LE';
