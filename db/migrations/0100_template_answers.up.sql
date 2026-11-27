-- 0100_template_answers · what the member answered to a template's own questions (design/32): the plan cut from it keeps them, so the
-- Studio shows what each answer changed and the plan can be fitted again. Null for a plan not cut through a template's questions.
alter table studio_plans add column template_answers jsonb null;
