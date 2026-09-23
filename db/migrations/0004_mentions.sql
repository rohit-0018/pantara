-- ─── ROUND 21 · D6 · NAMING A THING IS A REFERENCE, NOT A PIECE OF TEXT ─────
--
-- ⛔ `types.ts:459` DECLARES `person?: string` AND IT IS SINGULAR. It can hold
--    exactly one tag per post, so naming two people in one sentence is not
--    expressible — a cold reader found that and it is right. This is the join
--    that replaces it: **a post names any number of things.**
--    ⚑ The singular column STAYS. `D3` gave it a real key at `members(id)` and
--    `D2` classes it; deleting a column in the round that adds a join is two
--    migrations wearing one name. It is a convenience, and it is empty.
--
-- ⛔ AND THE TARGET IS THREE NULLABLE KEYS RATHER THAN ONE POLYMORPHIC COLUMN,
--    WHICH IS THE WHOLE POINT OF THE ROUND. A `target uuid` that could name a
--    member OR a job OR a project can carry NO foreign key — and `D2`'s
--    sentence is "the way you keep it is that the database refuses the row".
--    A polymorphic column is a reference the database cannot check.
--    *The cost is three columns and four check constraints. The alternative is
--    the guarantee this round exists to build.*

create table if not exists post_refs (
  post_id    uuid not null references posts(id),
  kind       text not null check (kind in ('member','job','project')),
  member_id  uuid references members(id),
  job_id     uuid references jobs(id),
  project_id uuid references projects(id),

  -- ⚑ WHAT THE AUTHOR ACTUALLY TYPED, KEPT BESIDE THE REFERENCE AND NEVER
  --    INSTEAD OF IT. The id is the reference; this is the run of text it was
  --    written as, so the renderer can find it in the sentence again. A member
  --    renamed tomorrow keeps this row: the LINK follows the id and the NAME
  --    shown is read back through it. *That is the rename test, and it is the
  --    whole reason a reference is not a piece of text.*
  as_typed   text not null,

  -- exactly one target, and `kind` agrees with which one it is
  constraint post_refs_one_target check (num_nonnulls(member_id, job_id, project_id) = 1),
  constraint post_refs_kind_member  check ((kind = 'member')  = (member_id  is not null)),
  constraint post_refs_kind_job     check ((kind = 'job')     = (job_id     is not null)),
  constraint post_refs_kind_project check ((kind = 'project') = (project_id is not null))
);

-- ⛔ ONE POST NAMES ONE THING ONCE. Typing a handle twice in a sentence is one
--    reference — the count beside a member has to be a count of posts, not of
--    keystrokes.
create unique index if not exists post_refs_post_member
  on post_refs (post_id, member_id)  where member_id  is not null;
create unique index if not exists post_refs_post_job
  on post_refs (post_id, job_id)     where job_id     is not null;
create unique index if not exists post_refs_post_project
  on post_refs (post_id, project_id) where project_id is not null;

create index if not exists post_refs_post   on post_refs (post_id);
-- the notice reads this one: every post that names ME
create index if not exists post_refs_member on post_refs (member_id);
