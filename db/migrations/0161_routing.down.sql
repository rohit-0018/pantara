-- 0161_routing
drop table if exists supplier_invites;
drop index if exists jobs_route_due_idx;
update jobs set state = 'withdrawn', withdrawn_reason = coalesce(withdrawn_reason, 'Done by the team.') where state = 'team_done';
alter table jobs drop constraint jobs_state_check;
alter table jobs add constraint jobs_state_check check (state in ('draft', 'open', 'accepted', 'delivered', 'confirmed', 'paid', 'withdrawn', 'expired', 'handed_back', 'disputed'));
alter table jobs drop column team_taken_at;
alter table jobs drop column team_person_id;
alter table jobs drop column route_held;
alter table jobs drop column route_waiting_at;
alter table jobs drop column route_moves_on;
alter table jobs drop column route_until;
alter table jobs drop column route_next;
alter table jobs drop column route;
alter table memberships drop column works_in;
alter table companies drop column route_moves_on;
alter table companies drop column route_known_first;
alter table companies drop column route_team_first;
