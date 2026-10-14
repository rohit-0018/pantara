-- ─── ROUND 31 · P5 · WHEN IT BREAKS FOR A MEMBER, SOMEBODY KNOWS ──────────
--
-- ⛔ **"SOMEWHERE A PERSON WILL ACTUALLY LOOK" IS THE WHOLE ROW.** *`console.error`
-- into a log nobody opens is the state we are already in — `lib/db/overlay.ts`
-- does exactly that inside the `.catch` that also feeds the ledger — and
-- `ROUND-23` spent three dev-server restarts on a fault whose message existed
-- and was thrown away.*
--
-- ⛔ **AND IT IS A TABLE RATHER THAN THE EXISTING LEDGER BECAUSE THAT LEDGER
-- LIVES ON `globalThis`.** *`lib/db/reached.ts` keeps it there, which was the
-- right call for its job — a route handler and a page are two bundles and two
-- copies of a module — but `globalThis` is PER-INSTANCE, and 55 files under
-- `src/app` are `force-dynamic` against 43 page routes, so every request may be
-- a different one.* **A health answer assembled from it describes the lambda
-- that happened to answer.** *The store is the one thing every instance shares.*
--
-- ⚑ **NO MEMBER CONTENT.** *A fault row carries what broke and for whom — the
-- route, the digest, the handle — and never the body of anything. A crash
-- reporter that copies what a member typed is a second incident.*
create table if not exists faults (
  id       uuid   primary key,
  -- the route the request was for, as Next reports it
  route    text   not null,
  -- 'render' · 'action' · 'route' — which phase threw
  phase    text   not null,
  -- the one-line message, truncated: a stack belongs in the log, not a column
  says     text   not null,
  -- ⛔ React's own digest, which is the ONLY thing that ties this row to what
  --    the member saw on `error.tsx` — that page prints it for exactly this.
  digest   text,
  -- whose session it was, when there was one. Never an address, never a body.
  handle   text,
  at       bigint not null
);
create index if not exists faults_at on faults (at desc);
