-- only rows still in rupees: a currency a member set since is theirs
update studio_plans p set budget_currency = b.old_currency from _0153_plan_budget_backfill b where b.plan_id = p.id and p.budget_currency = 'INR';
drop table _0153_plan_budget_backfill;
