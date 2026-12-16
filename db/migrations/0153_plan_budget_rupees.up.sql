-- QA 15 Dec Q15-6 (14 Dec #53): plans cut before #98 kept a budget said in rupees ("₹8 lakh") in the company's own currency, so Insights
-- read it as £800,000. The figure was stored as said; only its currency is put back, for a plan whose own goal states an amount in rupees
-- and none in pounds. What changed is kept in _0153_plan_budget_backfill, so down puts back exactly those rows.
create table _0153_plan_budget_backfill (plan_id uuid primary key references studio_plans(id) on delete cascade, old_currency text not null);
insert into _0153_plan_budget_backfill (plan_id, old_currency)
select id, budget_currency from studio_plans
where budget_minor is not null and budget_currency is not null and budget_currency <> 'INR' and created_at < '2026-12-13T07:00:00Z'
  and objective ~* '(₹\s*\d|\minr\s*\d|\d[\d,.]*\s*(lakhs?|lacs?|crores?|rupees?|inr)\M)'
  and objective !~* '(£\s*\d|\mgbp\s*\d|\d[\d,.]*\s*(gbp|pounds?)\M)';
update studio_plans p set budget_currency = 'INR' from _0153_plan_budget_backfill b where b.plan_id = p.id;
