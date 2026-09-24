-- ─── ROUND 27 · K3 · MONEY CAN LEAVE ──────────────────────────────────────
--
-- ⛔ **DRIVEN BEFORE THE ROW: `0 matches` for payout, withdraw or destination
--    across every act and the whole database layer.** *Every money row on the
--    list describes money ARRIVING and being HELD.* **"Released to the other
--    side" had no side to be released to.**
--
-- ── ⛔ ① A DESTINATION IS PROVED, NOT TYPED ───────────────────────────────
--
-- **THE ROW'S OWN WORDS: "a member can hold one or more payout destinations,
-- PROVED rather than typed."** *A typed account number is a string a member
-- believes; a proved one is a string a payments partner has confirmed belongs
-- to them.* **So `proved_at` is nullable and an unproved destination can never
-- receive** — the same shape as `credentials.verified_at`, for the same reason.
--
-- ⛔ **AND THERE IS NO PARTNER, SO NOTHING CAN BE PROVED TODAY.** *`proof` names
--    which one did it, and it has no value yet.* **`lib/money/payout.ts` carries
--    the environment variables and the refusal, exactly as `lib/db/mail.ts`
--    does for the address.** ⚑ *He places the values; the builder reads no key.*
--
-- ⚑ **`tail` IS THE ONLY PART OF THE REFERENCE THIS PRODUCT EVER STORES.** *The
--    last four characters, so a member can tell two destinations apart.* **The
--    full reference belongs to the partner that proved it and is not ours to
--    hold** — which is a regulatory position as much as a design one.
create table if not exists payout_destinations (
  id         uuid primary key,
  member_id  uuid   not null references members(id) on delete restrict,
  -- 'bank' · 'wallet'. Named rather than guessed from the shape of a string.
  kind       text   not null,
  -- what the member calls it: "Barclays, current"
  label      text   not null,
  -- the last four characters, and nothing else
  tail       text   not null,
  -- ⛔ NULL UNTIL A PARTNER SAYS IT IS THEIRS. An unproved one cannot receive.
  proved_at  bigint,
  -- which partner proved it. No value exists yet.
  proof      text,
  -- ⛔ RETIRED, NEVER DELETED. *A destination a payout went to has to stay
  --    readable, or the row that names it points at nothing.*
  retired_at bigint,
  added_at   bigint not null
);
create index if not exists payout_dest_member on payout_destinations (member_id, added_at desc);

-- ── ⛔ ② A PAYOUT IS A ROW, AND A FAILURE IS ITS OWN STATE ────────────────
--
-- **THE ROW: "a failed payout is ITS OWN STATE WITH ITS OWN ROW, never a silent
-- retry."** *A silent retry is a product that cannot tell "we are trying" from
-- "we gave up", and a member watching for money is the person least able to
-- wait for the difference.*
--
-- ⚑ **`asked` · `sent` · `failed` · `refused`.** *`refused` is this product
--    saying no before anybody is asked — no destination, not proved, no partner
--    — and it is the only state that exists today.*
create table if not exists payouts (
  id          uuid   primary key,
  member_id   uuid   not null references members(id) on delete restrict,
  -- ⛔ NULLABLE, because a payout REFUSED for having no destination still gets
  --    a row: the refusal is the thing the member needs to be able to read.
  destination uuid   references payout_destinations(id),
  gbp         bigint not null,
  state       text   not null,
  -- ⛔ WHY, ALWAYS. §M5's rule, applied to the direction money leaves in.
  why         text   not null,
  at          bigint not null
);
create index if not exists payouts_member on payouts (member_id, at desc);
