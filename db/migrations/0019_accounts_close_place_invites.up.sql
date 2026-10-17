-- 0019_accounts_close_place_invites · design/22 group A.
-- A company closed with its only person's account (SPEC §Account · 14, §Settings · 8): kept as a row so completed work stays on its
-- counterparties' records, but it no longer lists, acts or is found. Distinct from 'removed', which an operator decides.
alter table companies drop constraint if exists companies_state_check;
alter table companies add constraint companies_state_check check (state in ('active','restricted','suspended','removed','closed'));
-- where a session began (SPEC §Settings · 3): the client's coarse network ("82.13.x.x", "2a00:23c5::/32"), never the address itself
alter table sessions add column network text null;
-- the person who joined from a colleague's invitation; the seat is taken when their address is confirmed, not at join
alter table member_invites add column claimed_by uuid null references persons(id);
