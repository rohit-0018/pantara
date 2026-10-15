-- 0013_pair_access_two_sided · reverse of 0013_pair_access_two_sided.up.sql: one audience, the stricter of the two
alter table pair_access add column opened_to text not null default 'parties' check (opened_to in ('parties', 'members', 'public'));
update pair_access set opened_to = case
  when a_opens = 'parties' or b_opens = 'parties' then 'parties'
  when a_opens = 'members' or b_opens = 'members' then 'members'
  else 'public' end;
alter table pair_access drop column a_opens;
alter table pair_access drop column b_opens;
