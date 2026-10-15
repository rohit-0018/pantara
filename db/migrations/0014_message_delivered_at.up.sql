-- 0014_message_delivered_at · a held message released later is new to its reader from the moment it arrives, not from when it was written.
alter table messages add column delivered_at timestamptz null;
update messages set delivered_at = created_at where state <> 'held';
