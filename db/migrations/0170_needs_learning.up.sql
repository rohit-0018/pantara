-- 0170 · an industry's needs learn from receipts as the supply map does, from the hand weight (design/59, QA 18 Dec E-SY3)
alter table industry_field_needs
  add column hand_weight numeric(5, 2) null check (hand_weight is null or hand_weight between 0 and 10),
  add column receipts integer not null default 0 check (receipts >= 0);
update industry_field_needs set hand_weight = weight where source <> 'operator';
