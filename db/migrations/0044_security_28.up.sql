-- 0044_security_28 · round 28 security review (design/28-gaps/security.md).
-- K-1: "this wasn't me" asks for a password the account had in the undo window, so the old mailbox alone is no longer enough. The hashes a
-- password change or reset replaces are kept a month (core.sweep), and wrong passwords on one link are counted: five and the link is spent.
create table password_history (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  password_hash text not null,
  replaced_at timestamptz not null default now()
);
create index password_history_person_idx on password_history (person_id, replaced_at desc);
alter table email_reverts add column misses int not null default 0;
-- K-6: a job handed on starts the take-back clock again for its new holder.
alter table jobs add column handed_on_at timestamptz null;
-- K-7: a runner's re-admit is an invitation the company accepts, not a seat it is put in.
alter table society_invites add column readmit boolean not null default false;
