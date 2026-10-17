-- 0021_direct_jobs · a job offered straight to one company instead of posted openly (SPEC §Posting · 5) is seen and taken only by
-- the companies it was offered to, besides its two parties. Visibility still says who could see it if it were open; this says it is not.
alter table jobs add column direct boolean not null default false;
-- jobs already posted straight to a company, from the form or from a conversation, become what they were meant to be
update jobs set direct = true where id in (select subject_id from events where name = 'job.invited' and subject_type = 'job' and (coalesce((data->>'onPost')::boolean, false) or data ? 'fromConversation'));
