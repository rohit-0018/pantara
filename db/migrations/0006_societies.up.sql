-- 0006_societies · societies with doors as data, the feed, reports and appeals (design/05 §Societies, §Feed, §Moderation)

create table door_kinds (
  kind text primary key,
  evaluator text not null,
  description text not null
);
insert into door_kinds (kind, evaluator, description) values
  ('open', 'open', 'Anyone who applies is admitted at once.'),
  ('score_min', 'score_min', 'Admitted at once when the public score is at or above a bar; the gauge shows the same number.'),
  ('field', 'field', 'Admitted at once when the company has delivered confirmed work in a field.'),
  ('invite', 'invite', 'Only invited companies may apply; the runners decide.'),
  ('vote', 'vote', 'Members vote; admitted when the votes for reach a threshold.');

create table societies (
  id uuid primary key,
  slug citext not null unique,
  name text not null,
  purpose text not null,
  owner_company_id uuid not null references companies(id),
  door_kind text not null references door_kinds(kind),
  door_params jsonb not null default '{}'::jsonb,
  member_count int not null default 0,
  conversation_id uuid null references conversations(id),
  created_at timestamptz not null default now(),
  demo boolean not null default false
);

create table society_members (
  society_id uuid not null references societies(id),
  company_id uuid not null references companies(id),
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz null,
  primary key (society_id, company_id)
);
-- SPEC §Societies · U6: a room cannot be left ownerless
create or replace function society_members_keep_an_owner() returns trigger language plpgsql as $$
begin
  if (old.role = 'owner' and old.left_at is null) and (new.role <> 'owner' or new.left_at is not null) then
    if not exists (select 1 from society_members m where m.society_id = old.society_id and m.role = 'owner' and m.left_at is null and m.company_id <> old.company_id) then
      raise exception 'a society keeps at least one owner' using errcode = 'check_violation', constraint = 'society_last_owner';
    end if;
  end if;
  return new;
end $$;
create trigger society_members_last_owner before update on society_members for each row execute function society_members_keep_an_owner();

create table society_applications (
  id uuid primary key,
  society_id uuid not null references societies(id),
  company_id uuid not null references companies(id),
  state text not null default 'waiting' check (state in ('waiting', 'admitted', 'refused')),
  reason text null,
  decided_by uuid null references persons(id),
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create unique index society_applications_waiting_idx on society_applications (society_id, company_id) where state = 'waiting';

create table society_votes (
  application_id uuid not null references society_applications(id),
  company_id uuid not null references companies(id),
  vote boolean not null,
  at timestamptz not null default now(),
  primary key (application_id, company_id)
);

create table society_invites (
  id uuid primary key,
  society_id uuid not null references societies(id),
  company_id uuid not null references companies(id),
  invited_by uuid not null references persons(id),
  state text not null default 'sent' check (state in ('sent', 'used', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (society_id, company_id)
);

alter table jobs add constraint jobs_society_fk foreign key (society_id) references societies(id);
alter table conversations add constraint conversations_society_fk foreign key (society_id) references societies(id);

-- ───────────────────────────── the feed ─────────────────────────────
create table posts (
  id uuid primary key,
  company_id uuid not null references companies(id),
  person_id uuid not null references persons(id),
  body text not null,
  parent_id uuid null references posts(id),
  quote_of_id uuid null references posts(id),
  job_id uuid null references jobs(id),
  topic text null,
  field_id text null references fields(id),
  like_count int not null default 0,
  reply_count int not null default 0,
  search tsvector generated always as (to_tsvector('english', coalesce(body, ''))) stored,
  created_at timestamptz not null default now(),
  edited_at timestamptz null,
  deleted_at timestamptz null,
  demo boolean not null default false
);
create index posts_feed_idx on posts (created_at desc) where parent_id is null;
create index posts_parent_idx on posts (parent_id, created_at);
create index posts_field_idx on posts (field_id, created_at desc);
create index posts_topic_idx on posts (topic, created_at desc);
create index posts_search_idx on posts using gin (search);

create table post_likes (
  post_id uuid not null references posts(id),
  company_id uuid not null references companies(id),
  at timestamptz not null default now(),
  primary key (post_id, company_id)
);

create table post_edits (
  id uuid primary key,
  post_id uuid not null references posts(id),
  body_before text not null,
  at timestamptz not null default now(),
  by_person_id uuid not null references persons(id)
);

create table topic_follows (
  company_id uuid not null references companies(id),
  topic text not null,
  primary key (company_id, topic)
);

-- ───────────────────────────── reports and appeals: one queue (SPEC §Administration · 4, U3) ─────────────────────────────
create table reports (
  id uuid primary key,
  kind text not null check (kind in ('company', 'post', 'conversation', 'job')),
  subject_id uuid not null,
  by_company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  reason text not null,
  evidence jsonb null,
  state text not null default 'open' check (state in ('open', 'in_review', 'decided', 'appealed', 'appeal_decided')),
  owner_person_id uuid null references persons(id),
  decision text null check (decision is null or decision in ('upheld', 'dismissed')),
  decision_reason text null,
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
create index reports_state_idx on reports (state, created_at);

create table appeals (
  id uuid primary key,
  report_id uuid null references reports(id),
  company_id uuid not null references companies(id),
  by_person_id uuid not null references persons(id),
  about text not null,
  body text not null,
  state text not null default 'open' check (state in ('open', 'in_review', 'decided')),
  owner_person_id uuid null references persons(id),
  decision text null check (decision is null or decision in ('upheld', 'dismissed')),
  decision_reason text null,
  decided_at timestamptz null,
  created_at timestamptz not null default now()
);
