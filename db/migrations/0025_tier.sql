-- ─── ROUND 29 · N2 · THE COLUMN THREE ROWS WERE WRITTEN AGAINST ────────────
--
-- > # ⛔ **`members` HAS NO `tier`, AND EVERY GUARD WRITTEN AS A TIER CHECK THEREFORE CRASHES RATHER THAN REFUSING.**
-- > *Driven: `makeInvite.ts:42` and `revokeInvite.ts:26` both filter on
-- > `m.tier = 'house'`; Postgres answers `42703` and the route answers **500**.*
-- > **So `makeInvite`'s refusal sentence — "Only the house makes invitations" —
-- > is unreachable code, and a token could never be withdrawn either.**
--
-- ⛔ **AND IT IS WORSE THAN A DEAD GUARD: THE PAGE AND THE ACTS ASKED TWO
--    DIFFERENT QUESTIONS WITH ONE WORD.** *`app/invites/page.tsx:40` gates on
--    `isHouse()`, which reads the in-memory FIXTURE map; the acts gate on a
--    database column that has never existed.* **A member could therefore be
--    shown the page and be unable to use it.**
--
-- ── ⛔ WHAT THIS ROW SETTLES, AND WHAT IT DELIBERATELY DOES NOT ────────────
--
-- **It settles what a tier IS and where it lives: one column on `members`,
-- defaulting to `standard`, carrying the record's own three values.**
-- ⛔ **IT DOES NOT RULE WHAT `house` MEANS.** *`BRIEF-29`'s cut `N5` puts that
-- question to the founder — does issuing invitations stay something a member
-- can BUY at £320 a month, or become Pantara's own control that no money
-- opens — and it is on the queue as `M-LOCK`, BLOCKED.* **The gate stays
-- `house`, exactly as it reads today, so nothing here is built to be deleted by
-- the row that answers him.**
--
-- ⚑ **AND THE RECORD ALREADY LEANS ONE WAY, WHICH IS EVIDENCE FOR HIM RATHER
--    THAN A DECISION HERE: `tier = 'house'` is true of ONE member out of 65,
--    and that member is `pantara` itself.** *37 standard, 27 operator, 1 house.*
--
-- ⚑ **NOT NULLABLE, AND THE DEFAULT IS THE WEAKEST VALUE.** *A null tier would
--    make every `where tier = …` silently false and every `if` silently
--    permissive depending on which way it was written — the two behaving
--    differently on the same row is the fault this column exists to end.*
--    **A member who joins at the door is `standard`, which is what
--    `lib/db/members.ts` has been asserting in code since round 22.**
alter table members add column if not exists tier text not null default 'standard';

-- ⛔ AND THE VALUE IS CHECKED HERE RATHER THAN TRUSTED. *`isOperator()` reads
--    `t === "operator" || t === "house"`, so a typo'd fourth value would not
--    throw — it would quietly refuse, for ever, and read as a permissions bug.*
alter table members drop constraint if exists members_tier_known;
alter table members add  constraint members_tier_known
  check (tier in ('standard', 'operator', 'house'));

create index if not exists members_tier on members (tier);
