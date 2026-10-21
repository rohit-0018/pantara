-- 0050_template_questions · a template asks before it fits (client call 2026-10-19, item 34: "how many chefs would you like? Would you like
-- to rent?"): each question is a few choices, the first being the template as written, and a choice drops or adds rows. A plan keeps the
-- template it was cut from and the answers it was fitted with, so the questions can be asked again on it.
alter table cut_templates add column questions jsonb not null default '[]'::jsonb;
alter table studio_plans add column template_label text null references cut_templates(label) on delete set null;
alter table studio_plans add column answers jsonb not null default '{}'::jsonb;
