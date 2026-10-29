# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Binding documents

Start every session by reading `design/00-README.md` (then the files it lists, in order)
and `GUIDELINES.md`. Both are binding; this file is a map, not a substitute.
`design/12-plan.md` says what is being built this week; `design/DEVIATIONS.md` says what
differs from the client documents and why; `design/` is kept current in the same PR as the
code it describes.

Sources of truth, in order: `docs/Pantara_Scope_and_Timelinefinal.pdf` (what is in the
month) → `docs/Spec Document Demo.pdf` (how it behaves) → the prototype in `legacy/` (how it
looks; Race, SEO & GEO, Premium behaviour). `design/01-sources.md` has their section and
bullet counts.

## Commands

Setup and run (Node ≥ 24: `source ~/.nvm/nvm.sh && nvm use 24`):

```
docker compose up -d db            # Postgres 16 on :5433 (user/pass pantara)
cp .env.example .env.local         # every name is read in src/core/env.ts
npm run migrate up && npm run seed:system
npm run seed:local                 # local-only dev accounts (dev-owner@example.test …, password correct-horse-battery-staple)
npm run seed:demo                  # optional: companies, jobs, messages — every row demo=true
npm run seed:features              # optional, after both: every screen has something to test
npm run dev                        # http://localhost:3000
npm run worker                     # background jobs: mail, digests, exports, snapshots
npm run reset:local                # drop the local database, migrate, re-seed
cd legacy && npm run dev           # the prototype, http://localhost:3300
```

Verify (a change is not done without a test, GUIDELINES §5):

```
npm run check                      # typecheck + lint + all unit/act tests
npm run test                       # vitest on REAL Postgres (docker db must be up; a migrated template database is cloned per test file)
npx vitest run src/modules/jobs/__tests__/accept.test.ts    # a single test file
npm run journeys                   # Playwright: production build on :3100, fresh pantara_journey database
npx playwright test tests/journeys/week-1.spec.ts           # a single journey
npm run migrate verify             # every migration up and down on a scratch database
npm run db:types                   # regenerate Kysely types after a migration (commit them)
```

## Architecture

Next 16 App Router, Kysely on Postgres, zod, own sessions. No ORM magic: migrations are
SQL pairs in `db/migrations` (`NNNN_name.up.sql` + `.down.sql`, always both), types
generated into `src/core/db/types.ts`.

Layers (import direction is one-way; a contract test enforces the rules below):

- `src/app` — routes only: `(member)`, `(operator)/ops` (404 to non-operators), `(public)`,
  `api`. A page fetches through a module's `queries.ts` and renders `src/ui` components.
  No business logic, no SQL, no `process.env`.
- `src/modules/<name>` — one bounded area (28 of them: jobs, money, studio, records, …).
  Shape: `schema.ts` (zod), `queries.ts` (reads), `acts/<verb>.ts` (writes), `events.ts`,
  `notify.ts`, `jobs.ts`, `ui/`, `__tests__/`. A module never imports another module —
  except the aggregators `studio`, `assistant`, `search`, `seo`, which compose other
  modules' queries; nothing imports them back. Cross-module reaction happens through
  events: a module registers in-transaction listeners in its own `events.ts` (e.g. money
  reacts to `job.confirmed` without importing jobs). Jobs and listeners are wired in
  `src/registry/jobs.ts`.
- `src/core` — the kernel: db, auth (`authz.ts` / `may()`), `visibility.ts`, `events.ts`,
  `jobs.ts`, `ids.ts`, `env.ts`. Never imports from `modules` or `app`.
- `src/core/ports` — external services behind interfaces: `engine` (the AI: rules +
  Claude), `mailer`, `rail` (payments), `chain`, `identity`, `login`, `storage`. Each has a
  local stand-in (`console`, `manual`, `rules`); tests use fakes, never the network.
- `src/ui` — the design system (`design/11-ui-system.md`). Imports only `core/tokens` and
  React/motion.
- `legacy/` — the prototype. Reference only; never imported by `src/`.

The act contract (GUIDELINES §2): every member-initiated write is
`defineAct({ name, input, requires, rate?, run })` in `modules/<x>/acts/`. Inside `run`:
call `may(actor, action, subject)` before the first write, lock the row (`forUpdate()`),
re-check its state, write, `emit()` the event in the same transaction (act `jobs.accept` →
event `job.accepted`), and return `did(...)` or `refused(...)` — never throw for a refusal.
Direct `insertInto/updateTable/deleteFrom` is allowed only in `src/core`, a module's
`jobs.ts` (idempotent background handlers), and a module's `events.ts`; a test greps for
violations. Money/posting acts take an `opId` and are idempotent on it.

Reads: every read lives in `queries.ts`, takes the `viewer` when visibility applies, and
applies visibility in SQL `WHERE` (rules in `core/visibility.ts`) — a component never
filters for permission. Lists page by cursor. Aggregates render through `<Figure>` as
`{ value, n, thin, source }`, never a bare number.

Conventions that recur everywhere: acts `module.verb`, events `noun.past`, tables plural
snake_case, money is `bigint` minor units + currency, ids are uuidv7, time is
`timestamptz`. Public codes come from `core/ids.ts` sequences, never `max()+1`. Controls
render only when `may()` allows; otherwise `<WhyNot>` explains. New dependencies need a
line in `design/14-decisions.md`.

Deploy is Render (`render.yaml`): one web service, one Postgres, one cron hitting
`/api/internal/jobs/run` every minute to drain background work. `npm run release`
(migrations + system seed) runs pre-deploy.

## Rules that are easy to forget

- A member-initiated write goes through an act; background jobs (`modules/*/jobs.ts`),
  event listeners (`events.ts`) and `src/core` may write in their own `tx()` — exactly
  this, the contract test enforces it (26 Q-28). No `process.env` outside
  `src/core/env.ts`, no import from `legacy/` into `src/`.
- Every act calls `may()`; every list query applies visibility in SQL.
- Nothing generated in a query; demo rows carry `demo=true`.
- Every act test tags its spec line (`// @spec §A job · U2`); journeys assert on what the
  next render shows, not on the act's sentence.
- A change is done when its tests exist and `design/` is current; a deviation from
  SPEC/SCOPE/prototype gets a row in `design/DEVIATIONS.md` in the same PR. Say what you
  verified and how.
- Never pin Cloud Run traffic by revision name; never use `px0` (global rules).
