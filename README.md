# Pantara

A marketplace where companies post work, accept it, deliver it and confirm it, and where
every confirmed job builds a public record. The specification the client wrote and the
scope and timing document are the sources of truth: `design/00-README.md` is the map.

## Run it

```
nvm use 24
docker compose up -d db            # Postgres 16 on :5433
cp .env.example .env.local         # every name is read in src/core/env.ts
npm install
npm run migrate up && npm run seed:system
npm run seed:local                 # two accounts for this machine (see below)
npm run seed:demo                  # optional: six companies, fourteen jobs, rooms, a wire, messages, vouches, a project; every row demo=true
npm run dev                        # http://localhost:3000
npm run worker                     # background jobs: mail, digests, exports, snapshots
```

Locally, verification codes print in the server log (`MAIL_ADAPTER=console`).

`seed:local` makes dev-owner@example.test (owner of the company @devco, identity check
passed) and dev-ops@example.test (operator, pages under `/ops`); the password for both is
`correct-horse-battery-staple`. It refuses to run unless `APP_ENV=local`. Run `seed:demo`
after it and Dev Co starts with a confirmed job on its record, a job invitation, a
conversation, a vouch request and a room invite waiting, so every screen has something on
it. The demo seed goes through the real acts, resumes if it stops half way, and does
nothing the second time.

## Prove it

| Command | What it proves |
|---|---|
| `npm run check` | typecheck, lint, and every unit and act test on real Postgres (a template database per file) |
| `npm run journeys` | Playwright on a production build (`next start` on :3100, fresh database): the week-1 to week-3 walkthroughs and the every-screen pass (axe, 390 px, keyboard) |
| `npm run migrate verify` | every migration goes up and down cleanly on a scratch database |
| `npm run perf <url> <cookie>` | p95 time-to-first-byte under 600 ms on the five rail places |
| `npm run trace` | `design/TRACE.tsv`: which test proves which SPEC line, and which sections none does |
| `npm run backup` then `npm run restore-drill` | an encrypted dump restores into a scratch database with equal row counts, timed, recorded on `/ops/platform` |

A change is not done without a test (`GUIDELINES.md` §5). Say what you verified and how.

## How it is built

- Next 16 (App Router), Kysely on Postgres, zod, own sessions. No ORM magic: migrations are
  SQL pairs in `db/migrations`, types are generated (`npm run db:types`).
- Every write is an act (`src/modules/<name>/acts/`): validate, authorise with `may()`, lock,
  write, `emit` the event in the same transaction, return `did` or `refused`. Routes never
  touch the database; they read through a module's `queries.ts`.
- Modules do not import each other. They react through events (`events.ts`) and background
  jobs (`jobs.ts`), both registered in `src/registry/jobs.ts`. A contract test checks every
  rule in this list.
- AI sits behind ports (`src/core/ports`): the Studio and the assistant call an engine
  port that today is rules + Claude and can be another model tomorrow.
- `design/` holds the decisions, the module map, the UI system and the walkthroughs;
  `design/DEVIATIONS.md` is the running list of everything that differs from the SPEC or
  waits on the client.

## Deploy

Vercel runs the app and the cron routes (`vercel.json`); Neon holds the database; Stripe
(fiat rail), Resend (mail) and S3-compatible storage (Cloudflare R2) are the adapters, each
with a local stand-in (`manual`, `console`, `disk`). `.github/workflows/ci.yml` runs `check`, `migrate verify` and
`journeys` on every push. Every deploy runs `npm run release` against the target database
before traffic moves: migrations, then the system seed (fields, terms, the schedules that
back up, expire and digest; without it a host has no nightly backup). Production traffic always follows the latest revision; nothing is
pinned by name. The first staging and production deploys wait on project access.
