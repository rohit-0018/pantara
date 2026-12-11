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
npm run check                      # typecheck + lint + all unit/act tests (tsc needs NODE_OPTIONS=--max-old-space-size=4096, as CI sets)
npm run test                       # vitest on REAL Postgres (docker db must be up; a migrated template database is cloned per test file)
npx vitest run src/modules/jobs/__tests__/bounds.test.ts    # a single test file; add -t "<name>" for one test
npm run journeys                   # Playwright: production build on :3100, fresh pantara_journey database
npx playwright test tests/journeys/week-1.spec.ts           # a single journey
npm run migrate verify             # every migration up and down on a scratch database
npm run db:types                   # regenerate Kysely types after a migration (commit them)
```

The USDC escrow (`contracts/`, Foundry, ADR-016) is its own workspace, built and tested apart
from the app; `contracts/README.md` has the deployed addresses and deploy steps:

```
cd contracts && forge soldeer install && forge test    # unit, fuzz and invariant tests
ESCROW_LIVE_TEST=true npx vitest run src/modules/money/__tests__/escrow-live.test.ts   # app against the deployed contract (Arbitrum Sepolia)
```

On Windows, `npm run build` (and so `npm run journeys`) needs a POSIX script shell, since the
script sets `NODE_OPTIONS=` inline: `npm config set script-shell` to Git Bash, or run on Linux.

## The product

A marketplace where companies post work (a *job*, "brick" in the client's words), another
company takes it, delivers it, and both sides confirm; confirmed work builds a public record
and a score. The job's state machine is in `design/04-domain-model.md`; most modules react to
it. The **Studio** is the front door: a conversation that makes a single piece itself, or cuts a
goal into a plan of rows, some made by Pantara AI for credits, the rest posted as market jobs
(`design/30-engine-flow.md` is the flowchart). A plan becomes a *project*.

- Money: the buyer pays the price plus Pantara's fee on top (`takeRate` in `core/money.ts`);
  USDC holds keep the older fee taken from the payee. Pantara never holds funds on its own
  books; the ledger mirrors the rail (`design/08-payments.md`).
- Plans are Free, Operator and House (`core/plans.ts`: caps and features); investor plans are
  a separate track.
- Finished features can be hidden: `core/features.ts` (the Google connector) and
  `HIDDEN_PLACES` in `ui/nav-places.ts` (Contacts, the `crm` module). Do not read a hidden page
  as broken or missing.
- What waits on the client is in `design/OPEN-ASKS.md`; check it before building around a gap.

## Architecture

Next 16 App Router, Kysely on Postgres, zod, own sessions. No ORM magic: migrations are
SQL pairs in `db/migrations` (`NNNN_name.up.sql` + `.down.sql`, always both), types
generated into `src/core/db/types.ts`.

Layers (import direction is one-way):

- `src/app` — routes only: `(member)`, `(operator)/ops` (404 to non-operators), `(public)`,
  `api`. A page fetches through a module's `queries.ts` and renders `src/ui` components.
  No business logic, no SQL, no `process.env`.
- `src/modules/<name>` — one bounded area (31 of them: jobs, money, studio, records, …).
  Shape: `schema.ts` (zod), `queries.ts` (reads), `acts/<verb>.ts` (writes), `events.ts`,
  `notify.ts`, `jobs.ts`, `ui/`, `__tests__/`. A module never imports another module —
  except the aggregators `studio`, `assistant`, `search`, `seo`, which compose other
  modules' queries; nothing imports them back. Cross-module reaction happens through
  events: a module registers in-transaction listeners in its own `events.ts` (e.g. money
  reacts to `job.confirmed` without importing jobs). Jobs and listeners are wired in
  `src/registry/jobs.ts`. No test checks module imports, and some exist outside that list
  (`agent` and `connectors` compose others by design); do not add more.
- `src/modules/agent` — the Studio conversation: `loop.ts` runs a turn (system prompt, tools,
  context), `catalogue.ts` turns acts and queries into tools, `tiers.ts` gives each act a risk
  tier. A new act needs a tier; writes others see, and money, become proposals the member
  confirms. The model calls are in `src/core/engine` (`converse.ts` the chat, `claude.ts` and
  `cut.ts` the plan, `work.ts` a made piece, `site-*.ts` websites, ADR-020 to 030).
- `src/core` — the kernel: db, auth (`authz.ts` / `may()`), `visibility.ts`, `events.ts`,
  `jobs.ts`, `ids.ts`, `env.ts`. Never imports from `modules` or `app`.
- `src/core/ports` — external services behind interfaces: `engine` (the AI: rules +
  Claude), `mailer`, `rail` (payments), `chain`, `identity`, `login`, `storage`, `sandbox`
  (E2B), `stock` (photographs), `shot` (screenshots), `stt`, `google`. Most have a local stand-in (`console`, `manual`, `rules`); tests use fakes, never the network.
  `chain` is the Arbitrum escrow and the testnet faucet (viem); it is off unless
  `ESCROW_CONTRACT` is set, and tests reset it to off (`setChainForTests`). With it on, the
  `usdc` rail settles holds through the escrow's agent key (design/08).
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
(migrations + system seed) runs pre-deploy. Deploys go only through
`scripts/deploy-render.sh` (Render cannot read the private repo, so the script opens it for
the clone and closes it again); `vercel.json` also exists but Render is the live host.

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
