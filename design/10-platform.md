# 10 · Platform: environments, migrations, backups, logs, CI, deploy

Maps to SPEC §The platform underneath (21 lines) and §Administration · 3 (host settings,
unreachable database).

## Environments

| | local | test | staging | production |
|---|---|---|---|---|
| App | `next dev` :3000 | vitest / playwright | Vercel preview branch `staging` | Vercel production (`pantara1.vercel.app`, later the client's domain) |
| DB | Docker `postgres:16` `pantara_dev` | Docker `pantara_test` (template cloned per test file) | Neon branch `staging` (pooled URL for app, unpooled for migrations) | Neon `main` (same) |
| Mail | console + outbox | outbox-only | Resend (sandbox domain) | Resend |
| Storage | `./.data/files` | temp dir | R2 bucket `pantara-staging` | R2 `pantara-prod` |
| Rails | `manual` + Stripe test | fakes | Stripe test | Stripe live |
| Engine | `rules` (or `claude` with a dev key) | `rules` + recorded fixtures | `claude` | `claude` |
| Secrets | `.env.local` (gitignored) | none | Vercel env (preview) | Vercel env (production) |
| Demo data | `npm run seed:demo` | per-test fixtures | `seed:demo` once, rows `demo=true` | never |

`legacy/` runs on :3300 against its own PGlite folder; it is not deployed again.

## Environment variables (all read in `src/core/env.ts`; `*` = required in production)

```
APP_ENV*            local|test|staging|production
APP_URL*            public base URL used in mails and links
APP_KEY*            32-byte base64; encrypts TOTP secrets, signs file tokens
DATABASE_URL*       postgres://… (pooled)       DATABASE_URL_UNPOOLED (migrations)
MAIL_ADAPTER*       resend|console|outbox        RESEND_API_KEY  MAIL_FROM*  SUPPORT_EMAIL*
STORAGE_ADAPTER*    s3|disk                      S3_ENDPOINT S3_BUCKET S3_KEY S3_SECRET  DISK_DIR
ENGINE_ADAPTER*     claude|rules                 ANTHROPIC_API_KEY  ENGINE_MODEL ENGINE_MODEL_CHEAP ENGINE_PRICE_IN_MICRO ENGINE_PRICE_OUT_MICRO
RAIL_FIAT*          stripe|manual                STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET STRIPE_CONNECT_CLIENT_ID
RAIL_CRYPTO         usdc|off                     USDC_PROVIDER_KEY …
IDENTITY_ADAPTER*   manual|sumsub|veriff         IDENTITY_KEY IDENTITY_WEBHOOK_SECRET
INVITE_ONLY         true|false (default false)
CRON_SECRET*        bearer for /api/internal/*
LOG_LEVEL           info
SENTRY_DSN          optional
```

`/ops/settings` lists each name with present/missing (never the value). Boot refuses in
production when a `*` is missing, printing the names.

## Migrations

- Files: `db/migrations/NNNN_<name>.up.sql` and `.down.sql`. One concern per migration.
  Every `up` has a `down` that returns the schema (not the data) to the previous version.
- Runner: `scripts/migrate.ts up|down [n]|status|verify`. Uses the unpooled URL, wraps
  each file in a transaction, records in `schema_migrations`. `verify` runs: on an empty
  DB `up` all → `down` all → `up` all → compares `pg_dump --schema-only` of the first and
  third states (must be identical); then loads `seed:demo` and does `down 1 → up 1` for the
  last migration (data-compatible rollback of the newest change).
- Never run at app boot. Run in CI before deploy and as a deploy step (Vercel build
  command: `npm run migrate up && next build`, against the branch's DB).
- Types: `npm run db:types` runs `kysely-codegen` against the migrated local DB →
  `src/core/db/types.ts` (committed; CI checks it is current).

## Backups and the restore drill (SPEC §Platform · 5, 14)

- Neon: PITR window per plan (staging 1 day, production 7 days; raise when the client is on
  a paid plan). Branch-from-time is the first restore path.
- Independent nightly `pg_dump -Fc` by the worker (`scripts/backup.ts`) to R2 with 30-day
  retention, encrypted with `APP_KEY`-derived key.
- `scripts/restore-drill.ts` (weekly schedule): downloads last night's dump, restores into
  a fresh Neon branch or local DB, runs `migrate status`, counts rows in ten tables against
  the source, records duration and result in `settings_kv('ops','last_restore_drill')`,
  shown on `/ops/platform`. The first drill is run by hand in week 1 and its timing written
  in `DEVIATIONS.md`'s platform notes.
- As built (24 §1, L-10, L-12, L-13): dumps live in `DISK_DIR/../backups/<database>/`, one
  folder per database, so a test or journey server on the same disk never restores dev's
  dump. `pg_dump` runs on a snapshot exported from a repeatable-read transaction, and a
  `<dump>.manifest.json` beside it records that snapshot's `schema_migrations` versions and
  the ten row counts. The drill compares the restored database with the **manifest** (the
  same migrations as a set, the same counts exactly), never with live, which the 03:15 sweep
  and new activity have moved on; a dump without a manifest falls back to "restored never
  exceeds live". With no file named, a newest dump older than 26 h fails the drill with
  "the newest backup is N h old". Both directions stream (pg_dump → AES-GCM → file; file →
  decipher → `pg_restore` stdin): no whole dump in memory, no decrypted dump on disk. The
  `<db>_drill` database is dropped in a `finally`.

## Logs, errors, metrics (SPEC §Platform · 9, 20)

- `pino` JSON to stdout; Vercel keeps them; fields: `request_id`, `person_id` (hash),
  `company_id`, `route`, `act`, `duration_ms`, `outcome`.
- Every uncaught error: `faults` row with code `PT-xxxxxx`, the route, the request id, the
  stack (DB only), and the member's error page shows the code (SPEC §Platform · 21).
  `/ops/faults` lists newest first, matches a quoted code, clear / mark seen; a new fault
  mails the operators (category `system`, cannot be turned off).
- Metrics: a `metrics_daily` rollup job (requests, p50/p95 by route from logs via Vercel's
  log drain or from `events` timings; error rate; acts per kind) shown on `/ops/platform`.
  Sentry optional via `SENTRY_DSN`.

## Jobs and schedules

- Vercel Cron (`vercel.json`): `*/1 * * * *` → `GET /api/internal/jobs/run` with
  `Authorization: Bearer CRON_SECRET`; the handler drains due jobs for up to 50 s.
- `npm run worker` runs the same loop continuously for local and for a future
  long-running host; both call `core/jobs.ts::runOnce()`.
- Schedules are rows; the tick enqueues due schedules as jobs. Job handlers are idempotent
  by design (they check the target's state first).
- As built (24 L-4, L-5–L-8, L-11, L-22, L-25): cron hours and weekdays are **Europe/London**
  wall-clock time ("30 2 * * *" is 02:30 UK time all year; a time the spring change skips
  runs an hour on, once). `price_stats_daily.day` stays a UTC date. Each schedule is claimed
  by a conditional update on the `last_run_at` it was read with and enqueued in the same
  transaction, so overlapping ticks enqueue it once; a schedule with no `last_run_at` (and
  `seed:system` seeds now) waits for its next occurrence instead of firing on the first tick.
  A step past its 40 s budget is not re-queued: the runner stops waiting, a 30 s heartbeat
  keeps `locked_at` fresh, and the outcome is written when the handler really ends (a dead
  process lets the 10-minute stale-lock rule hand the row on). The outbox claims rows
  (`state='sending'`, `FOR UPDATE SKIP LOCKED`, a 10-minute lease) before sending; a
  transient failure waits 1 m, 5 m, 30 m, 2 h, 12 h (`next_attempt_at`); a missing template
  or a 4xx other than 429 fails at once; a code mail older than its code is dropped. The
  digest marks notices `where digested_at is null` and mails only the rows it marked.
  `core.sweep` keeps done queue rows 30 days (failed ones stay), read notices 180 days,
  sent or failed mail 90 days (13 B10), rate attempts 31 days.

## Journeys (Playwright)

`npm run journeys` prepares `pantara_journey` (drop, create, migrate, `seed:system`, one
operator), builds the app and starts it on :3100 in production mode (`next dev` refuses a
second instance per directory, and the production build is the better proof), then runs
`tests/journeys/*.spec.ts` with one worker. Codes and mails are read from `mail_outbox`
(`MAIL_ADAPTER=outbox`), never scraped from the UI. Traces are kept on failure under
`test-results/`.

## CI (GitHub Actions; repo to be created under the client's or our org)

`.github/workflows/ci.yml` is written: Postgres 16 service on :5433, Node 24, then
typecheck · lint · `migrate up` · `migrate verify` · `seed:system` · `backup` +
`restore-drill` · vitest · Playwright journeys. It runs on the first push.

1. `typecheck` (`tsc --noEmit`) · 2. `lint` (eslint incl. boundary + no-`process.env`
   rules) · 3. `unit+acts` (vitest on a Postgres service container) · 4. `migrations` (Docker Postgres: `migrate
   verify`) · 5. `journeys` (Playwright against a built app on Docker Postgres with system
   seed) · 6. `trace` (every SPEC line has ≥1 `@spec` tag; fails if coverage drops).
   A red run blocks merging to `main`; Vercel deploys production from `main` only.

## Deploy

- `main` → production; `staging` branch → staging; PR → preview with a Neon branch created
  by the Neon-Vercel integration (DB per preview).
- Build: `npm run migrate up` (against that environment's DB) then `next build`.
- Rollback: redeploy previous Vercel build + `migrate down 1` if the schema changed (the
  down files make this honest).
- Domains: `pantara1.vercel.app` stays as the walkthrough link throughout (SCOPE p2 "a
  shared link to the latest build throughout"); the Vercel project must be handed to us or
  we create a new one and point the same alias.

## The empty-database rule (SPEC §Platform · 1–3)

No query falls back to generated data. `seed:system` loads only fields, job types, plans,
credit prices, door kinds, terms v1. A test boots the app on that and fetches every route
in `core/public-routes.ts` plus every member route as a fresh member, asserting 200 and
the presence of an `EmptyState`. `seed:demo` loads the named demonstration dataset
(ported from the prototype's generator, reduced to ~60 companies / ~1,500 jobs / ~800
edges) with `demo=true`; `DemoMark` renders on every row with that flag.
