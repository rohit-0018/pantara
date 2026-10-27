-- 0062_inbox_outside_calls · reverse
drop index messages_held_idx;
drop table calls;
alter table messages drop column dismissed_at;
