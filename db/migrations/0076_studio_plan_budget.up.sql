-- The member's stated budget for a plan's work, kept apart from its words, so an over-budget cut is said and can be fitted (user decision 2026-11-08).
alter table studio_plans add column budget_minor bigint, add column budget_currency text;
