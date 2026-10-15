-- 0013_pair_access_two_sided · the shared page opens only as wide as both parties allow (SPEC §Two companies · U4).
alter table pair_access add column a_opens text not null default 'parties' check (a_opens in ('parties', 'members', 'public'));
alter table pair_access add column b_opens text not null default 'parties' check (b_opens in ('parties', 'members', 'public'));
update pair_access pa set
  a_opens = case when exists (select 1 from memberships m where m.person_id = pa.opened_by and m.company_id = pa.company_a) then pa.opened_to else 'parties' end,
  b_opens = case when exists (select 1 from memberships m where m.person_id = pa.opened_by and m.company_id = pa.company_b) then pa.opened_to else 'parties' end;
alter table pair_access drop column opened_to;
