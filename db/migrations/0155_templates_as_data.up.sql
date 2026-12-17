-- 0155_templates_as_data · Checklist 32: templates are data an operator keeps, and they learn from finished work (design/32).
-- edited_at: an operator changed the template on /ops/templates, so a release's system seed never writes over it again.
-- cut_template_outcomes: one row per confirmed job that was posted from a plan cut from a template, keyed to the template job's title:
-- what it really cost and how long it took, which the next plan cut from that template prices from once three have finished.
alter table cut_templates add column edited_at timestamptz null;
alter table cut_templates add column edited_by uuid null references persons(id) on delete set null;
create table cut_template_outcomes (
  job_id uuid primary key references jobs(id) on delete cascade,
  label text not null references cut_templates(label) on delete cascade,
  row_title text not null check (length(row_title) between 1 and 300),
  currency text not null,
  price bigint not null check (price >= 0),
  days numeric(8, 2) null check (days >= 0),
  confirmed_at timestamptz not null default now()
);
create index cut_template_outcomes_label_idx on cut_template_outcomes (label, row_title);
