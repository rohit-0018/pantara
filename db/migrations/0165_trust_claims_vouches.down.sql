-- 0165 down: vouches go back to one field-and-year vouch per pair. Vouches made under the new rules (a confirmation of a claim a member
-- wrote, a recommendation with no year) have no shape there and are removed; migrated ones return to what they were.
drop table vouch_asks;
delete from vouches where kind = 'confirmation' and claim_id <> id;
delete from vouches where year is null or field_id is null;
-- a migrated confirmation is the old vouch; a recommendation with a receipt was 'superseded' by that work under the old rule
update vouches set state = 'superseded', ended_at = coalesce(ended_at, now()) where kind = 'recommendation' and link = 'receipt' and state = 'confirmed';
drop index if exists vouches_offer_pair_idx;
drop index if exists vouches_confirm_once_idx;
drop index if exists vouches_claim_idx;
drop index if exists vouches_voucher_idx;
drop index if exists vouches_recommend_idx;
alter table vouches drop constraint vouches_shape;
alter table vouches drop constraint vouches_not_self;
-- one live vouch per pair again: the newest of any pair stays
update vouches v set state = 'withdrawn', ended_at = coalesce(v.ended_at, now()) from (
  select id, row_number() over (partition by least(from_company_id, to_company_id), greatest(from_company_id, to_company_id) order by offered_at desc) as n
  from vouches where state in ('offered', 'ignored', 'confirmed')) r where r.id = v.id and r.n > 1;
create unique index vouches_pair_live_idx on vouches (least(from_company_id, to_company_id), greatest(from_company_id, to_company_id)) where state in ('offered', 'ignored', 'confirmed');
alter table vouches drop column claim_id;
alter table vouches drop column kind;
alter table vouches drop column to_person_id;
alter table vouches drop column how_known;
alter table vouches drop column body;
alter table vouches drop column link;
alter table vouches drop column proven_false_at;
alter table vouches drop column points_lost;
alter table vouches alter column field_id set not null;
alter table vouches alter column year set not null;
drop table claims;
delete from appeals where report_id in (select id from reports where kind = 'claim');
delete from reports where kind = 'claim';
alter table reports drop constraint reports_kind_check;
alter table reports add constraint reports_kind_check check (kind in ('company', 'post', 'conversation', 'job'));
