-- 0122_activity · what members do, to explore and improve the product (owner 2026-12-01: "a good logging plan so that we can explore what
-- others do"; design/41). Three kinds: a Studio turn (always: running the service, the conversation is kept anyway), a page visit and a
-- tracked click (with the person only when they allowed analytics, consents.key 'analytics'; otherwise no person and no company, only the
-- plan). Nothing a member typed is copied here. Kept 180 days (admin job activity.prune).
create table activity (
  id uuid primary key,
  at timestamptz not null default now(),
  kind text not null check (kind in ('turn', 'page', 'click')),
  person_id uuid references persons(id) on delete set null,
  company_id uuid references companies(id) on delete set null,
  plan text,
  /** a page's route with ids and codes replaced (/studio/:id), a click's name, a turn's surface */
  name text not null,
  thread_id uuid references assistant_threads(id) on delete set null,
  data jsonb not null default '{}'::jsonb
);
create index activity_at on activity (at desc);
create index activity_kind_at on activity (kind, at desc);
create index activity_person_at on activity (person_id, at desc) where person_id is not null;
