alter table vouches drop column confirmed_by_offer;
update files set scan_result = 'clean', scanned_at = created_at where scan_result = 'unscanned';
alter table files drop constraint files_scan_result_check;
alter table files add constraint files_scan_result_check check (scan_result in ('pending', 'clean', 'infected', 'error'));
update requests set state = 'expired' where state = 'withdrawn';
alter table requests drop constraint requests_state_check;
alter table requests add constraint requests_state_check check (state in ('open', 'accepted', 'declined', 'expired'));
