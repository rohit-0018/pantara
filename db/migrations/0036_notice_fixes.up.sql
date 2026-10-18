-- 0036_notice_fixes · round 26 notices review.
-- N-4: the mail to the old address carries a one-time "this wasn't me" link, kept with the change for 7 days. Using it puts the old address
-- back, ends every session and stops the password, so the owner sets a new one through /forgot from their own address. Only the hash is kept.
create table email_reverts (
  id uuid primary key,
  person_id uuid not null references persons(id) on delete cascade,
  old_email text not null,
  new_email text not null,
  token_hash text not null unique,
  event_id uuid null,
  expires_at timestamptz not null,
  used_at timestamptz null,
  created_at timestamptz not null default now()
);
create index email_reverts_person_idx on email_reverts (person_id, created_at desc);
-- N-7: a material terms version is announced once to every active person; versions already published are not announced again.
alter table terms_versions add column announced_at timestamptz null;
update terms_versions set announced_at = published_at;
-- N-12: "is an earlier notice for this thread still unread and recently mailed" reads by index
create index notifications_thread_idx on notifications (person_id, href, emailed_at desc) where read_at is null;
