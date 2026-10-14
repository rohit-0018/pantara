# 12 · The four weeks

Follows SCOPE §03–§07 exactly (what is ready at the end of each week) and orders the
modules so each week's walkthrough is a whole journey on the latest build (SCOPE p2 "Each
stage is walked through live on the latest build"). Dates assume kickoff Monday
2026-10-19; adjust the column if kickoff moves.

## Week 1 (19–25 Oct) — Foundation, accounts and companies

Deliverable: a stranger can read what Pantara is, join, verify, set up a company, invite a
colleague with a role, change settings, accept terms, see their sessions, export and delete
their account. An operator can see faults and host settings. Staging and production exist,
migrations run, backups run, a restore has been timed.

| Day | Build | Proof |
|---|---|---|
| 1 | Repo restructure (legacy moved, new tree, Docker Postgres, migration runner, `0001_core`, codegen types, env, log, errors, act contract, authz, visibility resolver skeleton, rate, public routes, test harness) | CI green on an empty module set; act-contract tests |
| 2 | `accounts`: join, sign-in, verify, resend, reset, sessions/devices, 2FA, settings, terms acceptance, consents; mail outbox + Resend adapter; `ui` port of Shell/Nav/prim/draw/tokens | act tests; keyboard journey join→verify→settings |
| 3 | `companies`: memberships, roles, invites, transfer, switch, handle + redirects; `verification` manual adapter; `public` routes (welcome, promises, help, robots, sitemap, OG) | last-owner trigger test; outsider 404 tests |
| 4 | `admin` (faults, settings, invite links, member states, audit), `notifications` core path + prefs, export/deletion jobs, worker + cron, backups + restore drill | restore drill timed; fault code round-trip |
| 5 | Staging + production on Vercel/Neon; `seed:demo` labelled; empty-DB route sweep; walkthrough prep | Walkthrough 1 |

## Week 2 (26 Oct–1 Nov) — Work and money

Deliverable: post a job (form, template, Studio), see it in the market with filters and
search, invite a company, ask/answer, counter-offer, accept (atomic), hand back, deliver,
confirm on both sides, fund a hold, release, pay out, invoice; projects with order and
unblocking; the work list from both sides; the money dashboard.

| Day | Build | Proof |
|---|---|---|
| 1 | `jobs`: schema, post/edit/withdraw/repost/templates/drafts, market query with visibility/filters/search/sort/paging, `/jobs/[code]`, `/market` | concurrency accept test ready (fails until accept exists) |
| 2 | `jobs`: accept, counter-offers, questions, hand back/on, deliver, confirm, dispute, expire job, saved jobs/searches + evaluation job; `/work` | 20-parallel-accept test green; every refusal names its reason |
| 3 | `money`: ledger, holds, `manual` rail, Stripe Connect test adapter + webhooks, release on confirm, refunds, dashboard, payout destinations, invoices PDF job | ledger balance test; webhook idempotency |
| 4 | `projects` (dependencies, cycle trigger, unblock notifications, parts, timeline), `studio` (rules adapter + Claude adapter, plan editing, post via the one act, prices with samples), `prices` typical price | refusal-returns-reason test; posting spy test |
| 5 | Journey test join→post→match→agree→deliver→confirm→paid on staging; walkthrough | Walkthrough 2 |

Client inputs needed before day 3: fiat rail confirmation, fee, currencies (08).

## Week 3 (2–8 Nov) — Reputation, people and network

| Day | Build | Proof |
|---|---|---|
| 1 | `records`: documents, licences (self-confirm refused by DB), visibility resolver complete, sections/pins/hides, headline, preview-as, credential pages, views, score + history | resolver matrix test; credential without session |
| 2 | `vouches`; `race` (opt-in, four boards, faces); score recompute listeners | vouches-never-in-score test |
| 3 | `directory` (filters, sort, shortlist, compare, suppliers), `messages` (consent rule, held/released, job rooms, requests, to-job, attachments, search, mute/archive/report) | contact rule act test; job room on accept |
| 4 | `feed` (post/reply/like/quote/offer/edit/delete/topics/report, rate limit), `societies` (doors as data, apply/auto-admit/queue/vote, running transfer, room posts, scoped jobs, produced) | door evaluator = gauge test; scoped job invisible test |
| 5 | `network` (edges view, reach, path, gaps, intro requests, availability, export), `pairs` (`/with/[handle]`, concentration, access); walkthrough | Walkthrough 3 |

## Week 4 (9–15 Nov) — Intelligence, operations and finish

| Day | Build | Proof |
|---|---|---|
| 1 | `assistant` (Claude adapter with read-only tools, sources, metering, refusal on thin record, decompose/post via Studio), `premium` (plans purchasable via Stripe, caps in `may`, credits grant/spend) | empty-DB refusal test; cap refusal test |
| 2 | `seo` (scan job, findings, proposed jobs via the one act), `prices` (views, alerts, export, recompute), `search` (one query, grouped, ranked, visibility parity test) | search ⊆ module-query test |
| 3 | `notifications` complete (every category, digest job, mail), `moderation` queue + appeals, `admin` remainder, `support` tickets from error page | href-resolves test; audit row per decision |
| 4 | Every-screen pass: empty/loading/error on all routes, axe, keyboard, 390px screenshots; performance budget (p95 < 600 ms server time on the five rail places with demo data) | screens suite green |
| 5 | End-to-end review of the main journeys on production-mirroring staging; DEVIATIONS reconciled with the client; handover docs refreshed | Walkthrough 4 |

## What "done" means for a module

1. Every act has a test for what it writes and what it refuses, tagged `@spec`.
2. Every query is used by a page and has a visibility test where visibility applies.
3. Empty state, loading state, error state exist on its routes.
4. Its events notify through `notify()` and every notification `href` resolves.
5. `design/06-modules.md` bullets for it are all traced in `TRACE.tsv`.
6. The walkthrough script in `design/walkthroughs/week-N.md` runs green on staging.

## Risks to the dates (also in 13)

- Stripe Connect onboarding of the client's platform account (KYB) can take days: start
  in week 1.
- Motion+ licence decision (ADR-003) before week 1 day 2's UI port.
- Client inputs from SCOPE §09: payment preferences, identity provider, dispute handling,
  industries, legal notes. Defaults are stated in 01 so nothing blocks; they may cause
  rework if answered late.
