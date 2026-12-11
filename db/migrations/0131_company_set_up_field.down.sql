update job_drafts set body = jsonb_set(body, '{fieldId}', '"LE"') where body->>'jobTypeCode' = 'LEG.EW.ENTITY' and body->>'fieldId' = 'GN';
update studio_plans p set rows = (
  select jsonb_agg(case when r->>'typeCode' = 'LEG.EW.ENTITY' and r->>'fieldId' = 'GN' and r->>'postedJobId' is null then jsonb_set(r, '{fieldId}', '"LE"') else r end order by n)
  from jsonb_array_elements(p.rows) with ordinality as x(r, n))
where jsonb_typeof(p.rows) = 'array' and p.rows @> '[{"typeCode": "LEG.EW.ENTITY", "fieldId": "GN"}]';
update jobs set field_id = 'LE' where job_type_code = 'LEG.EW.ENTITY' and field_id = 'GN' and state = 'open' and holder_company_id is null and exists (select 1 from fields where id = 'LE');
update job_types set field_id = 'LE' where code = 'LEG.EW.ENTITY' and exists (select 1 from fields where id = 'LE');
