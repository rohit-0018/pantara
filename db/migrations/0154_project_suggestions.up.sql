-- Checklist 31 ("Make it a project": one click creates the project with its plans, suggested budget pots, suggested switches and the
-- business memory; nothing is posted or spent until the owner confirms). A suggested pot is made from the plan's total and counts for
-- nothing (no warning, no limit a Rule reads) until the owner keeps it; a suggested switch is an idea the owner switches on where it lives,
-- or puts aside.
alter table project_pots add column suggested boolean not null default false;

create table project_switch_ideas (
  project_id uuid not null references projects(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  -- 'site_watch': check the website every week; 'ai_answers': ask AI assistants every week; 'site_rule': a Rule on the website check
  kind text not null check (kind in ('site_watch', 'ai_answers', 'site_rule')),
  why text not null check (length(why) between 1 and 300),
  -- put aside by the owner ("Not now")
  dismissed_at timestamptz null,
  created_at timestamptz not null default now(),
  primary key (project_id, kind)
);
