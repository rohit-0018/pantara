-- 0156_plain_words · Checklist 35: what was stored before the Studio wrote plainly is said plainly too. A plan's or project's written
-- goal about the owner in the third person ("The member has £40k in savings") is said to them ("You have…"), notes about the
-- conversation ("The member skipped the questions…") are dropped, and a job not yet taken loses the owner's goal its description carried
-- ("From the objective: …"), which put their own money on the Market. The same rules as src/core/plain.ts, for the rows already there.
create or replace function pg_temp.plain(s text) returns text language sql immutable as $$
  select btrim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    regexp_replace(s, '[^.!?]*\m(the\s+)?(member|user)\s+(skipped|did not answer|didn''t answer|chose not to answer)\M[^.!?]*[.!?]?\s*', '', 'gi'),
    '\mThe\s+(member|user)''s\M', 'Your', 'g'),
    '\mthe\s+(member|user)''s\M', 'your', 'g'),
    '\mThe\s+(member|user)\s+has\M', 'You have', 'g'),
    '\mthe\s+(member|user)\s+has\M', 'you have', 'g'),
    '\m([Tt])he\s+(member|user)\s+(is)\M', '\1he_you are', 'g'),
    '\m([Tt])he\s+(member|user)\s+(wants|needs|plans|owns|runs|hopes|intends|expects)\M', '\1he_you_\3', 'g'),
    '\mThe\s+(member|user)\M', 'You', 'g'),
    '\mthe\s+(member|user)\M', 'you', 'g'),
    '\s*\mP-[A-Z0-9]{5,9}\M', '', 'g'))
$$;
-- the two placeholder forms above (kept apart so "is" and an -s verb agree) are finished here
create or replace function pg_temp.finish(s text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(s,
    'The_you are', 'You are', 'g'), 'the_you are', 'you are', 'g'),
    'The_you_(\w+?)s\M', 'You \1', 'g'), 'the_you_(\w+?)s\M', 'you \1', 'g'),
    '(\m[Yy]ou\M[^.;!?]*?\m(and|but)\s+)has\M', '\1have', 'g'),
    '(\m[Yy]ou\M[^.;!?]*?\m(and|but)\s+)(want|need|plan|own|run|hope|intend|expect)s\M', '\1\3', 'g')
$$;
update projects set title = pg_temp.finish(pg_temp.plain(title)) where title ~* '\mthe\s+(member|user)\M|\mP-[A-Z0-9]{5,9}\M';
update projects set objective = pg_temp.finish(pg_temp.plain(objective)) where objective ~* '\mthe\s+(member|user)\M';
update studio_plans set objective = pg_temp.finish(pg_temp.plain(objective)) where objective ~* '\mthe\s+(member|user)\M';
update jobs set description = regexp_replace(description, '\s*From the objective: .*$', '', 's')
  where state in ('draft', 'open') and description ~ 'From the objective: ' and length(regexp_replace(description, '\s*From the objective: .*$', '', 's')) > 0;
drop function pg_temp.finish(text);
drop function pg_temp.plain(text);
