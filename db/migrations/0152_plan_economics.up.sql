-- Checklist 28: a plan's start-up money. What one item sells for and costs, the sales a month while it grows and once settled, the rent,
-- the other running costs, the deposit and the first stock, each marked as the founder's, from a source (its url) or assumed by the cut.
-- Read with the plan's jobs (studio/startup.ts) for the cost to start, the profit on each item and the month the plan pays for itself.
alter table studio_plans add column economics jsonb;
