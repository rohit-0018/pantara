drop table project_switch_ideas;
-- a suggested pot counts for nothing; without the column it would count (QA 17 Dec MIG-03)
delete from project_pots where suggested;
alter table project_pots drop column suggested;
