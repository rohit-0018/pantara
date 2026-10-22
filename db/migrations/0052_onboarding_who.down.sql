drop table if exists join_requests;

alter table invite_uses alter column company_id set not null;

alter table companies drop column if exists registration_number;
alter table companies drop column if exists website;
alter table companies drop column if exists registered_in;

alter table persons drop column if exists contract_law;
alter table persons drop column if exists country;
alter table persons drop column if exists handle;
