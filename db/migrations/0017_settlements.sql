-- ─── ROUND 27 · K2 · MONEY MOVES, AND A REFUSAL MOVES IT BACK ─────────────
--
-- ⛔ **DRIVEN BEFORE THE ROW: `disputeJob` runs ONE statement — a state change —
--    and `refund` is a settlement kind NO ACT WRITES.** *`lib/seed.ts:1386` is
--    the only line in the tree that has ever produced one.* **With real money
--    that is a buyer whose funds sit still, with no mechanism to return them.**
--
-- ⚑ **AND THERE WAS NO TABLE AT ALL.** *Every settlement in the product is a
--    generated row. This is the first one a member can cause.*
--
-- ── ⛔ ① A RESOLUTION IS ROWS, AND A PARTIAL ONE IS TWO OF THEM ────────────
--
-- **THE ROW'S OWN WORDS: "a partial resolution writes two rows, not one adjusted
-- figure."** *An adjusted figure is a number somebody changed; two rows are two
-- movements, each with a direction, an amount and a cause.* **£4,000 back to the
-- issuer and £6,000 on to the holder is not "£10,000 at 60%" — it is two things
-- that happened, and `/money` can trace each of them to the test it turned on.**
--
-- ── ⛔ ② THE AUTHORITY IS A COLUMN, AND IT IS NULLABLE ON PURPOSE ──────────
--
-- > # ⛔ **THE MONEY DESIGN'S GOVERNING SENTENCE: PANTARA IS NEVER THE RELEASE AUTHORITY, FOR ANY KIND, EVER.**
-- > *A disputed hold therefore needs a NAMED decider, and the desk will not
-- > invent one — the brief says so in its own words: "build the mechanism with
-- > the authority as a parameter; leave the parameter empty and say so on
-- > screen."*
--
-- **SO `decided_by` IS REQUIRED ON EVERY ROW AND THERE IS NO VALUE FOR IT YET.**
-- *Not a default of `'pantara'`, which would be the product quietly making
-- itself the authority; not nullable, which would let a row exist with nobody
-- behind it.* ⚑ **Both parties agreeing IS an authority and is the one that
-- exists today: `decided_by = 'both'` is written only when both of them have
-- said the same thing.** *Anything else waits for him.*
create table if not exists settlements (
  id         uuid primary key,
  -- the job this moved money on
  job        text   not null,
  -- 'release' to the holder · 'refund' to the issuer. A 'hold' is the escrow
  -- arriving and no act writes one yet.
  kind       text   not null,
  -- ⛔ §M5 · WHAT CAUSED IT. *"A release with no cause is a number that
  --    appeared."* The generated rows have carried one since round nine and a
  --    row a member causes may not be the first without.
  cause      text   not null,
  -- ⛔ WHO DECIDED. See ② — there is no platform value for this.
  decided_by text   not null,
  from_h     text   not null,
  to_h       text   not null,
  part       int    not null,
  gbp        bigint not null,
  at         bigint not null
);
create index if not exists settlements_job on settlements (job, at desc);

-- ⛔ ③ AND THE PROPOSAL THAT PRECEDES IT. *Two parties agreeing is an authority;
--    "agreeing" is a state, and a state needs somewhere to live between the
--    first person saying it and the second.*
-- ⚑ **ONE ROW PER JOB PER MEMBER**, so a member changing their mind replaces
--    their own row rather than adding a second — the `primary key` is the rule.
create table if not exists resolutions (
  job        text   not null,
  said_by    text   not null,
  -- 'issuer' · 'holder' · 'split'
  outcome    text   not null,
  -- for a split: the pence that go BACK to the issuer. 0 for the other two.
  back_gbp   bigint not null,
  why        text   not null,
  at         bigint not null,
  primary key (job, said_by)
);
