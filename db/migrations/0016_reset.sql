-- ─── ROUND 27 · K1 · A CODE HAS A PURPOSE, AND A DOOR HAS A LIMIT ─────────
--
-- ⛔ **A MIGRATION IS RECORDED BY VERSION, SO A FILE THAT HAS RUN NEVER RUNS
--    AGAIN AND EVERYTHING ADDED TO IT AFTERWARDS IS DEAD TEXT.** *`0011` gained
--    a column after it had already run and every read of the jobs table threw
--    for most of round 23 while the product served perfect pages off the
--    fixture.* **So this is a new file and `0015` is not touched.**
--
-- ── ① THE PURPOSE, AND WHY A CODE WITHOUT ONE IS A HOLE ────────────────────
--
-- ⛔ **`email_codes` HELD ONE KIND OF CODE AND `verifyEmail` READ EVERY LIVE ROW
--    FOR THE MEMBER.** *Re-aiming that table at password resets without saying
--    which is which means **a code sent to prove an address would also set a new
--    password**, and a code sent to reset a password would silently verify an
--    address nobody proved.*
-- ⚑ **DEFAULT `verify`, because every row that exists today was minted to prove
--    an address** — `joinPantara` and `sendNewCode` are the only two writers and
--    both mean exactly that. *A backfill that guesses is a backfill; this one
--    reads the only two call sites and is a fact.*
alter table email_codes add column if not exists purpose text not null default 'verify';

-- ⚑ THE INDEX CARRIES THE PURPOSE TOO, because every read is now "the live codes
--    of this kind for this member" and an index that stops one column short is
--    an index the planner walks past.
create index if not exists email_codes_purpose on email_codes (member_id, purpose, created_at desc);

-- ── ② THE LIMIT ───────────────────────────────────────────────────────────
--
-- ⛔ **A RESET PATH IS THE CHEAPEST ACCOUNT-TAKEOVER SURFACE ON A PRODUCT THAT
--    HOLDS MONEY**, and today join, sign-in, reset and code-send are all public
--    with no cap at all. *The only thing limiting account creation is that mail
--    is not configured, which stops being true the moment the two mail variables
--    are set.*
--
-- ⚑ **ONE ROW PER ATTEMPT, AND THE WINDOW IS A `where` CLAUSE.** *`sessions`
--    settled this shape in round 22 and `email_codes` followed it: a table with
--    a cleaner is a second system; a `where` clause is not.* **Old rows cost a
--    row each and are never read; a later round may prune them, and until then
--    nothing depends on their absence.**
create table if not exists attempts (
  id      uuid primary key,
  -- ⛔ WHAT WAS TRIED: 'join' · 'signin' · 'forgot' · 'reset' · 'code'.
  gate    text   not null,
  -- ⛔ WHO TRIED IT, AND IT IS **HASHED**. *An address typed at a reset door is
  --    a fact about a person who may not even have an account here, and a table
  --    of them is a list of who tried.* **`scrypt` with a fixed salt would leak
  --    across rows; this is a plain SHA-256 of the lowered subject, which is
  --    enough to COUNT by and useless for reading back.**
  subject text   not null,
  at      bigint not null
);
create index if not exists attempts_window on attempts (gate, subject, at desc);
