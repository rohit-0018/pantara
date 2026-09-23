-- ─── ROUND 25 · J3/J4 · THE CREDENTIAL, AND IT IS THE BOUNDARY ─────────────
--
-- ⛔ **HIS WORDS, AND THEY ARE THE SPECIFICATION:** *"Email and password and the
--    email gets a one time code for verification of the email."*
--
-- ⛔ **AND THE RULED DESIGN, WHICH IS WHY THIS TABLE IS SEPARATE FROM `members`:
--    THE ABSENCE OF A CREDENTIAL ROW **IS** THE BOUNDARY BETWEEN REAL AND
--    INVENTED.** *1,470 jobs and 160-odd members were generated; none of them
--    has a row here and none of them can ever be signed in as.* **A nullable
--    column on `members` would have made that boundary a value somebody could
--    set by accident; a missing row cannot be set at all.**

create table if not exists credentials (
  member_id     uuid primary key references members(id) on delete restrict,
  -- ⛔ LOWERCASED BY THE CALLER AND UNIQUE HERE. *Two accounts on one address is
  --    the oldest hole in this shape.*
  email         text not null unique,
  -- ⛔ `scrypt$<salt>$<hash>`, NEVER RECOVERABLE. *Node's own crypto; no eighth
  --    runtime dependency, and `arch/BACKEND.md` prices the budget at eight.*
  password_hash text not null,
  -- ⛔ NULL UNTIL THE CODE IS ENTERED. **An unverified account may READ and may
  --    not ACT** — the same shape as every other gate in this product: a check
  --    stops an act, never a read.
  verified_at   bigint,
  created_at    bigint not null
);

-- ⛔ THE ONE-TIME CODE. **Hashed like the password**, because a code that can be
--    read out of the table is a password reset for anybody with the table.
-- ⚑ EXPIRY AND SINGLE USE ARE COLUMNS, NOT A SWEEPER. *`sessions` settled this:
--    a table with a cleaner is a second system; a `where` clause is not.*
create table if not exists email_codes (
  id         uuid primary key,
  member_id  uuid not null references members(id) on delete restrict,
  code_hash  text not null,
  expires_at bigint not null,
  used_at    bigint,
  created_at bigint not null
);
create index if not exists email_codes_member on email_codes (member_id, created_at desc);
