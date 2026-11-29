-- 0115_history_export · Plans doc "Data": activity and statement history 90 days on Free, 2 years on Operator, everything on House
-- (history_days, null = everything), the accounting export on House (accounting_export), and posting many jobs from a spreadsheet on House
-- (bulk_post). Audit 2026-11-29 (design/37 #20, #21).
update plans set features = features || '{"history_days": 90, "accounting_export": false, "bulk_post": false}'::jsonb where code = 'standard';
update plans set features = features || '{"history_days": 730, "accounting_export": false, "bulk_post": false}'::jsonb where code = 'operator';
update plans set features = features || '{"history_days": null, "accounting_export": true, "bulk_post": true}'::jsonb where code = 'house';
