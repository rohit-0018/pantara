-- ─── ROUND 24 · H2 · A TEMPLATE IS A ROW, AND SO IS A PROVIDER ─────────────
--
-- ⛔ HIS RULING, 2026-09-22, THIRD CONSEQUENCE, WORD FOR WORD: **"A TEMPLATE IS
--    A ROW, NOT A FILE. Operators write them up, they grow with the record, and
--    the day a human corrects a model's cut, that correction becomes a
--    template."** *That is the flywheel the two single-path answers do not buy:
--    the fallback teaches the library.*
-- ⚑ SO THERE IS NO RUNTIME FALLBACK TO A MODULE. `src/lib/cut/starters.ts` is
--    an INPUT TO `db:seed`, never a read path. With this table empty the cutter
--    has no templates and refuses by name, which is a state the gate drives.
--
-- ⛔ AND EVERY ROW A CUT EMITS CARRIES ITS PATH AND ITS CONFIDENCE — first
--    consequence, and it is not optional: *"A member is entitled to know
--    whether the nine jobs in front of them came from a written-up trade or
--    from a guess."* The path lives on the TEMPLATE because a template is the
--    thing that has one; a model's rows carry theirs from the provider.

create table if not exists templates (
  id         uuid primary key,
  label      text not null unique,        -- the slug an operator names it by
  title      text not null,               -- what it is, in the member's words
  domain     text not null,               -- the field it mostly sits in
  -- ⛔ WHAT IT MATCHES, AS WORDS AND NOT AS A REGEX. *An operator writes a
  --    template up; an operator is not going to write a pattern, and a pattern
  --    in a row is a second language nobody can read back.*
  matches    text not null,               -- space-separated terms, lowercased
  -- the jobs it emits: seq, typeCode, domain, title, dependsOn, gap
  rows       jsonb not null,
  -- ⛔ WHO WROTE IT. `platform` is Pantara's own; anything else is a member's
  --    handle, and `H3` will write one here every time a correction lands.
  source     text not null default 'platform',
  -- ⛔ AND IT CARRIES A CONFIDENCE. A template written up from three finished
  --    projects is not a template written up from one.
  confidence double precision not null default 0.5,
  created_at bigint not null
);
create index if not exists templates_domain on templates (domain);

-- ⛔ THE PROVIDER IS A ROW: WHICH ONE, ITS MODEL, ITS PER-CUT COST AND WHETHER
--    IT IS ENABLED. **With no row enabled the cutter is template-only and says
--    so — that is the DEFAULT, and it means this round ships working before any
--    key exists.**
-- ⛔ NO KEY IS EVER COMMITTED AND NO KEY IS EVER STORED HERE. This table names
--    a provider; where its credential lives is the founder's business and the
--    deny list already refuses the files secrets live in.
create table if not exists providers (
  id            uuid primary key,
  label         text not null unique,
  model         text not null,
  cost_per_cut  bigint not null default 0,   -- in credits, as the desk meters them
  enabled       boolean not null default false,
  created_at    bigint not null
);
