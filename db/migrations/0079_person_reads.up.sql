-- 0079_person_reads · SPEC §Messages L339, L355: read state is each person's own. One colleague opening a thread no longer marks it read for
-- everyone at the company. The company's own last_read_at stays: it is what the other side's "seen" receipt reads.
create table conversation_reads (
  conversation_id uuid not null references conversations(id) on delete cascade,
  person_id uuid not null references persons(id) on delete cascade,
  read_at timestamptz not null,
  primary key (conversation_id, person_id)
);
-- nothing turns unread on deploy: every current member starts where their company had read to
insert into conversation_reads (conversation_id, person_id, read_at)
select cm.conversation_id, m.person_id, cm.last_read_at from conversation_members cm
join memberships m on m.company_id = cm.company_id and m.removed_at is null
where cm.last_read_at is not null and cm.left_at is null
on conflict do nothing;
