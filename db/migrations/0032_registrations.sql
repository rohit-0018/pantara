-- ─── ROUND 39 · N2 · A DECLARED REGISTRATION, AND WHO CONFIRMED IT ─────────
--
-- > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "a declared number gets recorded but opens nothing until confirmed."**
-- > *And on who: **"somebody else must confirm it."***
--
-- ⛔ **THERE WAS NOWHERE TO PUT ONE.** *Driven 2026-09-25: no migration in this
-- tree adds a professional-registration column, the record loader hardcoded
-- `credentials: []` for every account that walked in, and the profile act
-- refused the field by name — while the take-refusal for a licensed field told
-- the member its way out was "a registered credential on your profile".*
-- **So the product's own instruction pointed at something no member in it could
-- do, and the 15 members who wear one wear it because a fixture dealt it.**
--
-- ⛔ **AND THE WORD NAMES THREE UNRELATED THINGS IN THIS TREE**, which is why
-- this table is NOT called `credentials`: *`0015_credentials.sql` is the sign-in
-- table of email, password hash and when the emailed code was entered ·
-- `Credential.tsx` is the exportable proof a member makes FROM delivered work ·
-- and this is a professional registration a register issued.* **A row written
-- into the first clears nothing about the third.**
--
-- ── ⛔ WHY `confirmed_at` IS A COLUMN AND NOT A VALIDATOR ───────────────────
--
-- **A typed registration is a string a member believes. A confirmed one is a
-- string somebody other than the member has checked against the register.**
-- *No amount of pattern-matching turns the first into the second — a valid SRA
-- number belonging to somebody else is a valid SRA number.* ⛑ **This is the
-- payout destination's `proved_at` exactly, and its own note says the same
-- thing about an account number.** *Following it rather than inventing a second
-- shape is `BRIEF-39`'s own instruction.*
--
-- ⛒ **`confirmed_by` IS NOT NULL WHENEVER `confirmed_at` IS NOT NULL, AND IT
-- MAY NEVER BE THE MEMBER.** *Both are enforced here rather than in a caller,
-- because the whole ruling is that the member is not the one who confirms.*
-- ⛔ **WHO may confirm is NOT settled and this table does not settle it** — the
-- column holds whoever did, and nothing in the product writes it today.
create table if not exists member_registrations (
  id           uuid primary key,
  member_id    uuid not null references members(id) on delete cascade,
  -- which licensed field it is claimed for: 'sra' · 'fca' · 'audit-firm'
  field        text not null,
  -- what the member typed, kept exactly as typed
  number       text not null,
  declared_at  bigint not null,
  -- ⛔ NULL UNTIL SOMEBODY OTHER THAN THE MEMBER HAS CHECKED IT.
  confirmed_at bigint,
  confirmed_by uuid references members(id),
  constraint registration_confirmed_has_a_confirmer
    check ((confirmed_at is null) = (confirmed_by is null)),
  constraint registration_not_confirmed_by_its_own_member
    check (confirmed_by is null or confirmed_by <> member_id)
);

-- one member does not declare the same number twice
create unique index if not exists member_registrations_once
  on member_registrations (member_id, number);
create index if not exists member_registrations_member
  on member_registrations (member_id);
