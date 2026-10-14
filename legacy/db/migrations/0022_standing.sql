-- ─── ROUND 28 · L3 · WORK MOVES YOUR STANDING ─────────────────────────────
--
-- > # ⛔ **DRIVEN: `grep -rn "standing" src/server/acts/` EXITS 1 WITH ZERO OUTPUT. NO ACT WRITES STANDING. NOT ONE.**
-- > *The model is good — an append-only log, a Beta posterior with `PRIOR_A = 2,
-- > PRIOR_B = 2`, the k-th delivery to the same counterparty worth 1/k — and it
-- > is aimed at an array the fixture fills.*
--
-- ⚑ **HIS OWN SENTENCE IS WHY THIS IS URGENT, AND HE SAID IT AS REASSURANCE:**
--    *"if their trust score is 0 and they have not done any kyc that is normal,
--    **as they use their account things will fall into place**."* **Today that
--    is false: a real member can deliver a real brick and every figure about
--    them stays exactly where the fixture left it.**
--
-- ── ⛔ ① APPEND-ONLY IN THE DATABASE, NOT BY CONVENTION ───────────────────
--
-- *The row's words.* **There is no `update` and no `delete` against this table
-- anywhere in `src/server/acts/`, and `npm run standing` asserts the count only
-- ever goes up.** ⚑ *A `unique (handle_id, job)` is what makes that safe to
-- retry: an act that runs twice writes one row.*
--
-- ── ⛔ ② NO MEMBER ACCUMULATES MORE THAN ONE COMPLETION FOR THE SAME JOB ──
--
-- **AND THE PATH THAT MAKES IT REAL IS IN THE ROW:** *`returnJob` sets
-- `state='open', holder=null` and `takeJob` lets any non-issuer retake an open
-- job — **so the same member can fail a job and later complete it**.*
-- ⛔ **SO THE KEY IS `(handle_id, job, kind)`, NOT `(handle_id, job)`.** *One
--    failure and one completion on one job by one member is a real history and
--    the record already writes it that way; two completions is the double count
--    the rule forbids.*
create table if not exists standing_events (
  id          uuid   primary key,
  handle_id   uuid   not null references members(id) on delete restrict,
  job         text   not null,
  -- 'completion' on verification · 'failure' on a dispute or a hand-back
  kind        text   not null,
  counterparty text  not null,
  -- the k-th delivery to the same counterparty is worth 1/k
  weight      double precision not null,
  k           int    not null,
  at          bigint not null,
  unique (handle_id, job, kind)
);
create index if not exists standing_events_handle on standing_events (handle_id, at asc);
