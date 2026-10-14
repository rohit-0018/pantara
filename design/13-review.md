# 13 · Review under live conditions

This is the design reviewed as if it were already live with ~1,000 beta companies, real
money moving, and a picky client walking it weekly. Each finding says what breaks, how
we know, and what the design does about it (with the file it changes). Findings marked
**CHANGED** altered 03/05/10 after this review.

## A. Correctness and races

| # | Scenario | What would go wrong | Resolution |
|---|---|---|---|
| A1 | Two companies press Accept on the same job in the same 50 ms | Both see "You hold it" | `jobs.accept` runs `SELECT … FOR UPDATE` on the job inside the transaction and re-checks `state='open' and holder is null`; the loser gets "Somebody took it 0.1 s ago". Test: 20 parallel accepts on a real Postgres. **CHANGED**: act tests run on Docker Postgres, not PGlite — PGlite is single-connection and cannot exercise lock contention (03, 10 amended). |
| A2 | Both sides confirm at the same instant | Two `job.confirmed` events; money released twice | Confirmation act locks the job row; the flip to `confirmed` happens in whichever transaction sees both rows after its own insert; the other sees `state='confirmed'` already and emits only `confirmed_by`. `holds.state` transition `held→released` is guarded by `WHERE state='held'` and the row count is checked. |
| A3 | Member double-clicks "Post" | Two jobs, two holds | Every act accepts an optional `opId` (uuid minted by the client on render). `defineAct` keeps `(actor.personId, opId)` in `events.request_id` with a unique partial index for 24 h; a repeat returns the first result. Mandatory for `jobs.post`, `money.*`, `premium.subscribe`, `feed.post`. (05: `events.request_id` unique where not null.) |
| A4 | Rail webhook arrives before our transaction that stored `rail_ref` commits | Webhook finds no hold → dropped | Webhooks are stored first (`rail_webhooks`, unique `event_id`), then processed by a job with retry/backoff; unknown refs retry for 1 h then write a fault. Never 500 to the provider. |
| A5 | Release call to the rail succeeds but our DB write fails after | Money moved, ledger says held | Order: write `released` + ledger rows + `job.paid` in a tx with `holds.rail_release_ref` null → commit → call rail → on success write the ref; a reconcile job compares `released` rows with null ref against the rail hourly and repairs. The dashboard shows "release pending" for that window; nothing prints "paid" until the ref is stored. (08 amended: `paid` is set when the rail confirms, not at release intent.) |
| A6 | Label/code collision | Duplicate job code | `sequences` row locked `FOR UPDATE`; never `max()+1`. |
| A7 | Cycle in project dependencies via two concurrent inserts | A cycle slips past two independent checks | The trigger runs per insert in the same statement; concurrent inserts into the same project serialise on an advisory lock `pg_advisory_xact_lock(hashtext(project_id))` taken by the act. |
| A8 | Score recompute reads a job whose confirmation is in flight | Score off by one event | Recompute runs inside the act's transaction after the write, on the same connection; it sees its own writes. |
| A9 | Last owner removed while another owner is being demoted concurrently | Company with no owner | Trigger counts active owners under `FOR UPDATE` of the company row, taken by both acts. |
| A10 | Session revoked while a request is mid-flight | Act succeeds after revoke | `viewer()` loads the session at request start inside the act's transaction with `FOR SHARE`; revoke is a later commit; the single in-flight act completes, nothing after it. Acceptable and documented. No validity caching anywhere (SPEC "ends it everywhere at once"). |

## B. Platform and operations

| # | Scenario | What would go wrong | Resolution |
|---|---|---|---|
| B1 | Vercel functions open too many Postgres connections | Neon connection limit hit under a burst | App uses the **pooled** URL (pgbouncer, transaction mode); `postgres` driver with `prepare: false`, `max: 1` per instance; migrations and the worker use the unpooled URL. No session-level features (no `SET`, no prepared statements, advisory locks only `_xact_` variants). (03 amended.) |
| B2 | Neon scale-to-zero cold start | First request after idle takes ~1 s | Production compute set to always-on (paid Neon plan); staging may scale to zero. Health check pings every 5 min. |
| B3 | A job (export of a large account, PDF batch) exceeds the cron handler's 50 s | Job never completes, retried forever | Job handlers are **resumable**: payload carries a cursor; the runner stops a step at 40 s and re-enqueues with the cursor; `max_attempts` counts failures, not steps. Export streams to storage in parts. (03 amended.) |
| B4 | Two cron ticks overlap | Same job run twice | `FOR UPDATE SKIP LOCKED` + `locked_at`; a lock older than 10 min is considered dead and reclaimed. Handlers are idempotent. |
| B5 | PDF rendering | Playwright/Chromium not available on Vercel | `@react-pdf/renderer` (pure JS). |
| B6 | Virus scanning | No ClamAV on Vercel | Week 1–4: type sniffing, size ceilings, image re-encoding via `sharp`, documents served as attachments with `nosniff`; `files.scan_result` stays `pending` and the UI says "not yet scanned" on documents. A scanning adapter (external API or a worker container with ClamAV) is a one-file addition after the month. Recorded in DEVIATIONS. **The SPEC says "scanning"; we say exactly what is and is not done.** |
| B7 | Mail domain not verified | Codes never arrive; nobody can act | Day-1 task: Resend domain + SPF/DKIM on the client's DNS (client input). Until then staging uses Resend's sandbox and the outbox page shows every mail; the operator can read a code from `/ops/mail` — and that page is operator-only. Delivery failures are rows, shown, and alert operators. |
| B8 | A migration fails halfway in production | Half-applied schema | Each file runs in one transaction (Postgres DDL is transactional); `down` exists; deploy runs `migrate up` before `next build`, so a failed migration fails the deploy and production keeps the old build. |
| B9 | Backup exists but was never restored | Restore fails on the day | Weekly automated restore drill with timing on `/ops/platform`; first drill by hand in week 1. |
| B10 | Logs contain personal data | GDPR exposure | Log fields: hashed person id, company id, route, act, duration; never emails, bodies or IPs. Mail outbox keeps the address (needed to show failures) with 90-day retention job. |
| B11 | Error page leaks | Stack to a member | Error boundary renders only the code; test asserts no stack/env in the HTML. |
| B12 | Time | Deadlines compared in the wrong zone | All timestamps UTC in the DB; "overdue" is `deadline < now()` in SQL; rendering uses the person's timezone from settings. |

## C. Money (08) under real conditions

| # | Scenario | Resolution |
|---|---|---|
| C1 | Payer funds, holder never delivers, deadline passes | `jobs.expire` does not touch accepted jobs; the poster may hand it back → `hold.refunded`; or dispute → frozen → operator. The dashboard shows the clock on every held job. |
| C2 | Payer disappears after confirmation (automatic release does not need them) | Release is automatic on both confirmations; payout to the payee's destination follows. |
| C3 | Payee has no payout destination at release | Funds stay in the platform balance on the rail, ledger shows `released, unpaid-out`; payee is notified every 3 days; `/money` shows "add a destination". |
| C4 | Currency: job in EUR, payee wants GBP | Payout in the hold's currency only; conversion is the rail's or the bank's; refused otherwise with reason. Multi-currency stats never mix. |
| C5 | Fee invoicing and VAT | Fee line invoiced separately by Pantara; VAT fields on company; **accountant input pending** (DEVIATIONS). |
| C6 | Regulatory | Pantara holds no funds; rails are the custodians; terms say so (**legal input pending**). If the client insists on a self-custody crypto escrow in the month, that is a scope change: an audited contract cannot be delivered in four weeks. Stated plainly. |
| C7 | Chargeback on a card-funded hold after release | Stripe debits the platform balance; the ledger records a `chargeback` entry against the payee's company; the job is flagged; operator queue item. Terms must allow recovery from the payee. |
| C8 | Test mode vs live keys mixed | `env.ts` refuses `sk_test_` in production and `sk_live_` outside production. |

## D. Product and client expectations

| # | Risk | Resolution |
|---|---|---|
| D1 | The client compares the new build to the prototype and sees "less" (Life, Clerk, Flows, Consensus, Workroom gone) | They are in SCOPE §08.3 as later stage; DEVIATIONS lists them with the SCOPE line; the switcher keeps the group headings so the map still reads as "twenty places" with the later ones marked "later stage" rather than removed silently. |
| D2 | "Where did the 1,468 jobs go?" on first login | The demo dataset is loadable on staging, labelled; production starts empty by design (SPEC §Platform · 1). The walkthrough happens on staging with demo data plus the client's own real account. |
| D3 | The Studio quality without a licensed model key | `rules` adapter is the floor and refuses honestly; `claude` adapter needs `ANTHROPIC_API_KEY` (ours for the month, client's after). |
| D4 | SEO & GEO "template and level of automation refined together" | Week 4 day 2 builds the scan + findings + proposed jobs; the findings template is a config file reviewed with the client in walkthrough 3. |
| D5 | Vouches, seats, settings, search, notifications prefs are new to the client (not in the prototype) | They are SPEC sections; the walkthroughs show them in the week SCOPE names. |
| D6 | The Race "optional for users" | Opt-in default off; the board shows only opted-in companies; a company's rank is visible only to itself unless opted in. |

## E. Performance budget (demo dataset: 60 companies, 1,500 jobs, 800 edges, 5,000 messages)

| Page | Query plan | Budget (server, p95) |
|---|---|---|
| `/market` | one query, indexes on (state, posted_at), field, society; tsvector GIN; cursor paging 40 rows | 150 ms |
| `/jobs/[code]` | job + events (idx subject) + questions + offers + confirmations + hold | 120 ms |
| `/work` | two indexed scans (company, holder) + overdue predicate | 120 ms |
| `/record/[handle]` | company + resolver + deliveries (idx holder, state) + score history | 150 ms |
| `/network` | materialised `network_edges` (refreshed by a debounced job, ≤ 1/min) + bounded CTE | 200 ms |
| `/inbox` | conversations by member with unread subquery (idx conversation, created_at) | 120 ms |
| `/search` | four tsvector queries unioned, limit 20 each | 200 ms |
| `/money` | holds by company (idx) + sums | 100 ms |

Measured in week 4 day 4 with `tests/perf/budget.spec.ts`; a regression fails CI.

## F. Open questions for the client (asked in week 1, defaults applied until answered)

1. Fiat rail: Stripe Connect UK platform account — confirm; who owns the Stripe account?
2. Fee: 2.5% of price at release, invoiced to the payer — confirm or change.
3. Currencies: GBP + EUR + USD + USDC — confirm.
4. Stablecoin route for the month: via the fiat rail's stablecoin checkout or Coinbase
   Commerce; self-custody escrow contract is after the month.
5. Disputes on held funds: operator decides (release/refund/split) with written reason —
   confirm.
6. Identity provider: manual operator confirmation for the month, Sumsub/Veriff adapter
   after; or pick one now (cost per check ≈ £1–3).
7. Industries: keep the 12 crypto-protocol fields as seed; add others?
8. Terms and data policy text: counsel's draft date.
9. Motion+ licence (ADR-003).
10. DNS access for mail (Resend) and the production domain.
11. Vercel project `pantara1` ownership (transfer or alias).

## G. What this review changed

- 03/10: act tests on Docker Postgres (A1); pooled vs unpooled URLs and driver settings (B1);
  resumable jobs (B3).
- 05: `events.request_id` unique partial index for idempotency (A3); `holds.rail_release_ref`
  (A5); `files.scan_result` gets `pending` (B6); `companies.vat_number`, `vat_rate` (C5);
  `ledger_entries.kind` includes `chargeback` (C7).
- 08: `paid` set on rail confirmation (A5); chargeback handling (C7); key-environment check (C8).
- DEVIATIONS: scanning deferred (B6), VAT pending (C5), later-stage areas (D1).
