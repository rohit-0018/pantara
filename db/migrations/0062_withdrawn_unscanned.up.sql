-- 0062_withdrawn_unscanned · Week 3 close (2026-10-26).
-- Q30: a withdrawn vouch's request reads "Withdrawn", not "Expired"; the ones withdrawn before this read so too.
alter table requests drop constraint if exists requests_state_check;
alter table requests add constraint requests_state_check check (state in ('open', 'accepted', 'declined', 'expired', 'withdrawn'));
update requests q set state = 'withdrawn' from vouches v
  where q.subject_type = 'vouch' and q.subject_id = v.id and q.state = 'expired' and v.state = 'withdrawn';
-- SPEC l.73 (Q25): an upload taken while no scanner runs is "unscanned", not "clean"; every upload before this was never scanned.
alter table files drop constraint if exists files_scan_result_check;
alter table files add constraint files_scan_result_check check (scan_result in ('pending', 'clean', 'infected', 'error', 'unscanned'));
update files set scan_result = 'unscanned', scanned_at = null where scan_result = 'clean' and kind <> 'export';
-- Q27: an offer made back to a company whose offer waits confirms it; it still counts in the offering company's monthly ceiling.
alter table vouches add column if not exists confirmed_by_offer boolean not null default false;
