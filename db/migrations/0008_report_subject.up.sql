-- 0008_report_subject · the company a report is about, so a decision against it can be shown to it and appealed
-- (SPEC §Help and support: "a decision against your company … can be appealed; you see where it has got to here").
alter table reports add column subject_company_id uuid references companies(id);
create index reports_subject_company_idx on reports (subject_company_id) where subject_company_id is not null;
-- existing rows: a company report is about that company; a post report is about the post's company
update reports set subject_company_id = subject_id::text::uuid where kind = 'company' and subject_company_id is null;
update reports r set subject_company_id = p.company_id from posts p where r.kind = 'post' and p.id::text = r.subject_id::text and r.subject_company_id is null;
