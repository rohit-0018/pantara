-- ─── ROUND 21 · D4 · WHO IS LOOKING ─────────────────────────────────────────
--
-- ⛔ AN OPAQUE RANDOM TOKEN IN A TABLE, NOT A STATELESS JWT. `arch/BACKEND.md`
--    §② refuses `jose`, `arctic`, `next-auth` and GoTrue at ZERO packages:
--    "no crypto to hand-roll, because we are not making a stateless JWT — we
--    have a database. It also buys instant revocation, which a JWT does not."
--
-- ⚑ SIGNING OUT DELETES THE ROW, NOT JUST THE COOKIE. A cookie-only sign-out
--    leaves a live credential on whatever copied it.

create table if not exists sessions (
  token      text primary key,
  member_id  uuid not null references members(id),
  created_at bigint not null,
  expires_at bigint not null
);
create index if not exists sessions_member on sessions (member_id);
