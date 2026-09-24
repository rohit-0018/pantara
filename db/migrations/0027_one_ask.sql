-- ─── ROUND 30 · M5 · ONE OUTSTANDING ASK, AND THE TABLE SAYS SO ───────────
--
-- ⛔ **THE ACT ALREADY CHECKS, AND A CHECK IN AN ACT CANNOT SURVIVE A RACE.**
-- *Two presses that arrive together both read "no outstanding row" and both
-- insert.* **`askToBePaid` is the only write path — `npm run acts` asserts that
-- over the whole tree — so the check catches every ordinary double press. This
-- catches the simultaneous one.**
--
-- ⚑ **AND IT IS PARTIAL, WHICH IS THE WHOLE POINT.** *This product RULES that
-- every ask writes a row INCLUDING the ones it refuses itself — migration
-- `0018` and `askToBePaid.ts` both say so, because a refusal with no row is a
-- member who asked and has nothing to read.* ⛔ **A unique index over all
-- payouts would overrule that deliberate decision.** *`where state = 'asked'`
-- constrains only money actually in flight: a member may hold any number of
-- refusals and exactly one live request.*
--
-- ⛔ **`0018` HAS ALREADY RUN, SO THE COLUMN CANNOT BE APPENDED TO IT.** *Round
-- twenty-three: a column appended to a migration that had already run made
-- every read of the jobs table throw for most of a round, and the product
-- served perfect pages from the fixture the whole time.*
create unique index if not exists payouts_one_outstanding
  on payouts (member_id)
  where state = 'asked';
