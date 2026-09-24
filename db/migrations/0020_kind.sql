-- ─── ROUND 28 · L1 · A POSTED BRICK CARRIES WHAT IT PAYS IN ───────────────
--
-- ⛔ **DRIVEN: `src/lib/db/jobs.ts:92` STAMPS `kind: "cash"` ON EVERY
--    MEMBER-POSTED ROW, AND `postBrick()` TAKES NO KIND.** *There are eight
--    asset kinds in `types.ts:32` and a member could declare exactly one of
--    them by posting.*
--
-- ── ⛔ ① ONE KIND PER POSTED BRICK THIS ROUND, AND THE COLUMN SAYS SO ──────
--
-- **The row's own limit: "`postBrick` takes a single `price` and `jobs.ts:91`
-- builds a one-part consideration; a multi-kind brick has nowhere to put the
-- second figure. The control is single-choice."** *Several kinds on one brick is
-- the Studio's round, and a column that could hold two would be an invitation
-- to write the half of it that does not exist.*
--
-- ⚑ **DEFAULT `cash`, because every row that exists today was written by a path
--    that stamped exactly that.** *A backfill that guesses is a backfill; this
--    one reads the only writer and is a fact.*
alter table jobs add column if not exists kind text not null default 'cash';

-- ── ⛔ ② AND THE ACCEPTANCE BECOMES A ROW THE SERVER CAN READ ──────────────
--
-- > # ⛔ **THE DECLARATION THAT LOOKED LIKE A RECORD WAS `localStorage`.**
-- > *`src/lib/accept.ts:25` — `ACCEPT_KEY = "pantara.accept.v1"`, **one
-- > browser-global key, not keyed by member**, so two members on one device
-- > share one.* **`grep -rn "readAcceptance|defaultAcceptance" src/server/acts/`
-- > returns ZERO: no server act can read it, and `postBrick` is a server act.**
--
-- ⛔ **AND THE FALLBACK WAS WORST FOR EXACTLY THE MEMBER THIS ROUND IS ABOUT.**
--    *`accept.ts:29` derives accepted kinds from `BRICKS.filter(b => b.holder
--    === handle)` — FIXTURE bricks — falling back to `["cash"]`.* **A brand-new
--    member holds zero fixture bricks, so their only accepted kind was cash.**
--
-- ⚑ **ONE ROW PER MEMBER PER KIND.** *A set, not a JSON blob: it is queried as
--    "does this member take equity", and a blob answers that by being parsed.*
create table if not exists accepts (
  member_id uuid   not null references members(id) on delete restrict,
  kind      text   not null,
  at        bigint not null,
  primary key (member_id, kind)
);
