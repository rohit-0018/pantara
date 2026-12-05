# Pantara

A marketplace where companies post work, accept it, deliver it and confirm it, and where
every confirmed job builds a public record. The specification the client wrote and the
scope and timing document are the sources of truth: `design/00-README.md` is the map.

## Merging `hamilton/uilatest` (PR #45, 2026-12-01)

UI work only; main is merged in and nothing conflicts. What to know before it goes out:

- **One migration: `db/migrations/0123_job_card_bg_fifty_six`.** Sixteen new job card pictures (41 to 56: four GIFs, six videos,
  six photos; `src/modules/jobs/ui/card-bg`, credited in its `CREDITS.md`) are offered on Post a job, and the form already takes 1 to
  56. The migration only widens `jobs_card_bg_check` from 1..40 to 1..56; no rows change, and its down sets any 41..56 back to the
  default look. It runs with `npm run release` on deploy (Render's pre-deploy); locally, `npm run migrate up`. Until it has run, a job
  posted with one of the new pictures is refused by the database.
- **New media in `public/card-bg`** for those pictures (jpg stills and mp4 loops), about 30 files.
- **The house cursor is removed on purpose** (the client, through the user: "the mouse pointer has this orange box, remove it"):
  `ui/CursorDot.tsx`, its CSS in `globals.css` and the sandbox preview's copy (`core/engine/html.ts` `withHouseCursor`) are gone. Main
  had resized it to 12px the same day; this branch removes it.
- **`/welcome` is redrawn** (`src/modules/public/ui/landing`): its own bar, no opening split there (`ui/SplitReveal` `OWN_OPENING`),
  and a signed-in visitor is sent Home. Its hero background is React Bits' Molten Metal, kept in the tree as plain WebGL2 (MIT with
  Commons Clause, noted in `design/14-decisions.md`).
- **One new dependency: `lenis`** (smooth scroll on `/welcome` only). `three` was tried and taken back out.
- **CI**: `ci.yml` now gives Node a 4 GB heap (`NODE_OPTIONS=--max-old-space-size=4096`); `tsc --noEmit` ran out of memory at the
  default on main's runs from 2026-12-01. `npm run build` sets the same heap, so the deploy build has it too. The Postgres health check now asks for `pantara_dev`.
- Every change from the client's asks has its row in `design/DEVIATIONS.md`.

## Run it

```
nvm use 24
docker compose up -d db            # Postgres 16 on :5433
cp .env.example .env.local         # every name is read in src/core/env.ts
npm install
npm run migrate up && npm run seed:system
npm run seed:local                 # two accounts for this machine (see below)
npm run seed:demo                  # optional: six companies, fourteen jobs, rooms, a wire, messages, vouches, a project; every row demo=true
npm run seed:features              # optional, after both: every feature has something to test (table below)
npm run reset:local                # start over: drop the local database, migrate, run every seed again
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

### Test every feature, one by one

`npm run seed:features` (after `seed:local` and `seed:demo`, local only, safe to run twice) leaves
every screen with something waiting for Dev Co and for the operator. Sign in as
dev-owner@example.test (also dev-manager@ and dev-viewer@ for the roles), and as
dev-ops@example.test for `/ops`; the password for all is `correct-horse-battery-staple`.

### Test accounts (local and the staging host; `npm run seed:testers` after the other seeds)

Every one uses the password `correct-horse-battery-staple`. The script refuses a production database.

| Sign in as | What it is |
|---|---|
| dev-owner@example.test | Owner of Dev Co, identity checked: the full member view |
| dev-manager@example.test | Manager at Dev Co: can act, cannot change the plan or remove people |
| dev-viewer@example.test | Viewer at Dev Co: reads everything, every form shows why it cannot act |
| dev-ops@example.test | Operator, no company: the `/ops` pages |
| dev-solo@example.test | An individual (Sol Okafor), working under their own name |
| dev-new@example.test | Joined, email not confirmed: the verify page shows the code on a test host |
| dev-multi@example.test | Owner of Two Hats Studio and manager at Dev Co: "Act as" switches |
| demo-northwind@, demo-halide@, demo-tessellate@, demo-ferro@, demo-marrow@, demo-ione@demo.pantara.invalid | The other side of Dev Co's jobs (posters, holders, licensed firms) |

| Feature | Where to look |
|---|---|
| Jobs in every state | `/work` (open, accepted, delivered waiting for your tick, paid, disputed, handed back, withdrawn and re-cut, expired); `/market` for the open ones, the "Disputed" state too |
| Questions, counter-offer, invitation | the open job "Explorer front end…": one question to answer, a counter-offer to decide, an invitation Northwind can accept or decline |
| Hand-on | Northwind's job "Held by Dev Co, hand-on proposed…": Northwind decides on its job page |
| Draft, template, saved job, saved search | `/jobs/new` (Drafts, Templates), `/market/saved` |
| Money | `/money`: To fund now (accepted, unpaid), Paid in waiting, Held for you, Received and Paid out with invoices, a payout destination and a £1,000 payout request; the USDC job's instructions |
| Operator money queues | `/ops/money`: a USDC receipt to confirm, a release and a refund to record, a dispute to decide, a payout to send |
| Societies | `/societies`: Explorer builders (yours, vote door, two applicants), Score seventy (score door, try to apply), Capital table (invitation in your requests) |
| Requests | `/inbox/requests`: a vouch offered to you, a society invitation, an offer on your Wire post |
| Messages | `/inbox`: a live thread, an archived one, a muted one, and a message to Ione held by their contact rule |
| Wire | `/wire`: your two posts with a reply, a quote and a like; a topic and a field followed |
| Network | `/network`: lines from accepted jobs, reach, availability on, an introduction you asked for |
| Record | `/record/devco`: headline, links, a declared licence waiting for confirmation, a credential link, location shown to members only |
| Project and Studio | `/projects` (Explorer v2 with a dependency and an invitation out), `/studio` (a priced plan with one row posted) |
| Help on every screen | "Ask about this page" in the top bar (phone: the More sheet) opens `/assistant?about=<page>`: what the screen is for, what you can do, state words; asking "what can I do here" or "how do I …" is free; "what is waiting on me", a job code, and "cut: …" (through the Studio) also work |
| USDC escrow and test money | `/faucet` for 1,000 tUSDC and 0.001 test ETH (Arbitrum Sepolia, with the escrow settings in `.env.local`, see `contracts/README.md`); a USDC job then shows Fund from wallet on `/money` and My Work |
| Assistant, prices, SEO | `/assistant` (a thread of two), `/prices` (a saved view and an alert), `/seo` (a finished scan with three proposed jobs) |
| Plans | `/premium`: an Operator plan purchase pending until the operator records it on `/ops/money` |
| Help | `/help`: two tickets, one answered |
| Operator | `/ops/checks` (an entity check started), `/ops/tickets`, `/ops/reports` (a report taken, an appeal), `/ops/members` (Ione restricted), `/ops/invites`, `/ops/faults` (two), `/ops/settings` (plans), `/ops/platform` (last 24 h) |
| Roles | sign in as dev-viewer@: every write control is gone and the page says why |
| Background work | `npm run worker` in a second terminal: exports, releases on the rail, mail, digests; without it those sit "waiting" on `/ops/platform` |

Step by step, with what each screen should say: `design/walkthroughs/local-test-script.md`.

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

The host is Render; `render.yaml` is the blueprint. One web service runs
the app with a persistent disk at `/var/data` for files and backups; one cron job calls
`/api/internal/jobs/run` every minute with the bearer, which ticks the schedules and drains
due background work; one Render Postgres 16 holds the data. Stripe (card rail), Resend
(mail) and Anthropic (the model) are adapters with local stand-ins (`manual`, `console`,
`rules`). `preDeployCommand` runs `npm run release` against the database before traffic
moves: migrations, then the system seed (fields, terms, plans, the schedules that back up,
expire and digest). Zero-downtime deploys are Render's default; nothing is pinned.

Steps, first time: (1) push to GitHub and apply the blueprint from the Render dashboard;
(2) fill the `sync: false` env vars (APP_URL, Resend key and MAIL_FROM on a verified domain,
SUPPORT_EMAIL, the Stripe key and the webhook secret for `https://<app>/api/webhooks/stripe`,
USDC treasury address, Anthropic key if the model is on). The blueprint sets `APP_ENV=production`, which refuses an `sk_test_`
key at boot: give it a live key, or set `APP_ENV=staging` on the service to run on Stripe test keys; (3) once live, `curl /api/health`
(database reachable), sign in, run `design/walkthroughs/local-test-script.md` against the
host; (4) point the custom domain at the service and set APP_URL to it; (5) make the first operator with a one-off job on the web service: `npx tsx scripts/make-operator.ts ops@your-domain` prints a one-time password, which the person changes at once under Settings → Security.
`.github/workflows/ci.yml` runs `check`, `migrate verify`, backup + restore drill and
`journeys` on every push. There is no Vercel config: the Render cron job is the one scheduler.
