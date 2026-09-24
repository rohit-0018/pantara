-- ─── ROUND 27 · K5 · THE PUBLIC DOOR HAS A LOCK ON IT ─────────────────────
--
-- ⛔ **DRIVEN BEFORE THE ROW: the join and sign-in endpoints are public with no
--    cap, no token and no invite check.** *The only thing limiting account
--    creation is that mail is not configured —* **which stops being true the
--    moment he sets the two mail variables.**
--
-- ── ⛔ ① "THE 1000" IS A NUMBER THE PRODUCT KNOWS, NOT A HOPE ─────────────
--
-- **THE ROW: "the invite link is a real token that can be REVOKED and COUNTED."**
-- *A link he forwards to a thousand people is forwarded again by some of them.
-- Without a token, "a thousand beta members" is a sentence somebody said; with
-- one, it is `sum(used)` and the difference is the whole row.*
--
-- ⚑ **`cap` IS PER TOKEN, not per platform.** *One link for a cohort of fifty
--    and another for a single person are the same mechanism at two numbers, and
--    a cohort link that has been forwarded stops at its own edge rather than
--    eating somebody else's allocation.*
create table if not exists invites (
  -- the code that travels in the link. Short enough to read out loud.
  code       text   primary key,
  -- what it is for, in the words of whoever made it: "the first fifty"
  note       text   not null,
  -- how many accounts it may make. 0 is not "unlimited", it is "none".
  cap        int    not null,
  used       int    not null default 0,
  made_by    uuid   references members(id),
  made_at    bigint not null,
  -- ⛔ REVOKED, NEVER DELETED. *A token that made accounts has to stay
  --    readable, or the accounts it made point at nothing.*
  revoked_at bigint
);

-- ⛔ ② AND WHICH ACCOUNT CAME THROUGH WHICH TOKEN. *`sum(used)` says how many;
--    this says who, which is what makes a revocation something an operator can
--    reason about rather than a counter going down.*
create table if not exists invite_used (
  member_id uuid   primary key references members(id) on delete restrict,
  code      text   not null references invites(code),
  at        bigint not null
);
create index if not exists invite_used_code on invite_used (code, at desc);
