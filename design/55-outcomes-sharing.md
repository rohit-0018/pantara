# 55 · Outcomes, receipts, copying and sharing, and the API

Checklist Part 5 items 60, 67-68, 72, 73, 74 and 75. Migration `0164_outcomes_sharing`. Module `outcomes` (new), `api` (new), with
changes to `jobs` (the receipt), `projects` (copying), `studio` (prices) and `agent` (the shortlist tool).

## What it is, in one paragraph

Every finished brick is kept once as an **outcome**: what kind of work it was (field and job type), who did it (a company, Pantara AI,
or the owner's own team), what it really cost, how long it took, which checks passed, and a measure taken before and after. The
outcomes add up, in the background, to the **outcomes library**: per field and job type, the real cost, the time, who did it best and
what result it got, with no business named. The Studio prices from it, Pantara AI shortlists from it, and Ideas suggests from it. Every
finished brick has a **receipt** built from the same row. An owner can let other founders **start from a real plan**, can **share a
result** by a public link, and can give their own software an **API key** to send work and fetch finished work with its receipt.

## Tables (0164)

| Table | What it holds |
|---|---|
| `outcomes` | One row per finished brick, keyed on `source` (`job:<id>`, `ai:<work id>`, `own:<plan id>:<seq>`), so collecting twice writes nothing new. `doer` is `people`, `ai` or `in_house`; `cost_minor`+`currency` for a job, `credits` for a piece Pantara AI made. `in_library` false for demo rows, a demo party, a direct offer, a room (society) job, an operator decision and Capital. `measure_kind` `website` or `plan`, with `before_*`, `after_*`, `measure_unit`, `measure_href`. `accounts` only while the owner consents. `learned_at` once the business memory has the lesson. |
| `outcome_stats` | The library: one row per field, job type (`''` = every type), doer and currency. `n`; cost p25/p50/p75; days p50; checks passed %; results measured, how many went up, the median change and its unit; `best` (doer company ids with their figures); accounts n and median monthly sales. Thin rows (n < 3) keep the count and nothing else. |
| `outcome_consents` | The owner's yes or no to the business's own accounts going in, with who said it and when. |
| `projects.copy_allowed`, `copy_allowed_at`, `copied_from` | The owner's switch to let others start from the project, and the project a copy came from. |
| `shares` | A result shared by link: 12 random letters and digits as the id, `kind` `business_check` / `website` / `milestone`, the `subject` (the check's id, the site, the plan's id). One live link per subject; `stopped_at` closes it. |
| `api_keys` | Per-company keys: name, the person who made it, the first 12 characters to recognise it, the SHA-256 `hash` (the key itself is never kept), `may_post`, `last_used_at`, `revoked_at`. |
| `api_work` | Work a key sent: the draft it was kept as and, once posted, the job. |

## Measures (item 60)

- **Website work** (fields FE, DS, GR; Pantara AI's website pieces): the website check of the company's site before the work started and
  the first one after it finished. When no check runs within a day of the work finishing, `outcomes.measure` runs one, free, once,
  as the weekly watch does (`visibility_scans.weekly = true`, `credits = 0`).
- **A plan's success measure** when it holds a number ("40 bookings a month"): what the owner recorded on the plan's result
  (`plan_result.set`) before the work and after it.
- When the after is in, the business learns it: one line in its business memory (`business_notes`, kind `fact`, source `plan`), once.
- The business's own accounts (monthly sales, profit per item) go in only while the owner's switch is on (Settings → Privacy, "Your
  accounts in the outcomes library"). Until Xero or QuickBooks is connected they are the owner's estimates from Money & profit, marked as
  estimates. Turning it off clears them from every outcome already kept; the next rollup rebuilds the library without them.

## The library (item 72)

Background jobs: `outcomes.collect` (every six hours, and after each `job.confirmed` / `job.paid`) keeps new outcomes and takes the
measures again; `outcomes.rollup` (daily, 02:10) rebuilds `outcome_stats` in one transaction. Pure aggregation is in
`outcomes/library.ts`, so it is tested without a database.

Anonymised: no title, description or buyer goes into `outcome_stats`; a group under three outcomes keeps only its count, and the accounts' monthly sales are said only from three businesses or more (`accounts_n` counts businesses); the only
companies named are the doers who did the work best (two or more of it, active, not demo), whose own records already show the work.

Reads (`outcomes/queries.ts`), every figure `{ value, n, thin, source }`:

- `libraryFor(field, type, currency)`: the type's own figures when there are three, else the field's. Used by the job receipt ("what
  similar work usually costs") and the Studio.
- **Studio prices**: `studio/acts/plan.ts` `estimate()` reads `libraryFor` when Prices has nothing for a row's field; the row's price
  source says "finished work on Pantara, N jobs" (`basis: "library"`).
- **Pantara AI shortlists**: `shortlistFor` is the `shortlist` read tool in the Studio conversation (`agent/catalogue.ts`), never
  naming the company asking.
- **Ideas**: `projects/jobs.ts` reads the library's typical price first, then Prices; `ideasFromScan` adds what the library measured
  ("Website work here moved the check by +12 in 5 of 7 jobs").
- `/prices/outcomes`: every line of the library, and what worked for the viewer's own business.

## Receipts (items 67-68)

`/jobs/:code/receipt` for a job (confirmed or paid), `/projects/:code/plans/:id/receipt/:seq` for a part of a plan made by Pantara AI or
done in-house. Both render `jobs/ui/Receipt.tsx`: what was asked, who did it (the company, Pantara AI, or your own team), who checked it
and which checks passed, what was paid (or the credits used) and when, the result measured afterwards (or that it is still to be
measured), and the library's line for this kind of work. What was paid is each side's own figure (the poster what left it, the holder
what reached it after the fee; a refund, a split or money never paid in says so), and it and the result are shown to the two sides only:
anyone else who may see the job reads the receipt without them (QA 18 Dec H2, H3). Reachable from the job page (beside "← Market") and from every done row on a
plan (the Status cell).

## Copying a real plan (item 73)

- `projects.allowCopy` (owner): the switch on the project page, "Let others start from it".
- `/projects/real` lists projects whose owners allowed it with at least one finished job; `/projects/real/:code` shows each part, who
  did it, what it really cost and how long it took, and its result. Signed-in members only; never a demo company's.
- `projects.copyPlan` ("Start from this plan"): a new project of the founder's, `copied_from` the source; every plan copied as a draft
  (`path = 'copy'`), each finished job's row priced at what it really cost and timed in weeks, nothing posted, nothing marked done; the
  companies that did the finished jobs invited into the new project (`project_members`, notified) unless the founder unticks it.
  Only the work is copied (title, field, type, checks, phase, order, and a finished job's scope, real price and weeks); the owner's objective,
  an unposted row's scope, each row's reasons, route and Pantara AI settings, and capital rows stay theirs, and `/projects/real` shows no objective.

## Sharing results (item 74)

`outcomes.share` / `outcomes.stopSharing` (owner) on the business check's page (the check and the website's latest check) and on a
finished plan's page (the milestone). `/shared/:id` is public, with OpenGraph title, description and image, `noindex`, and a link back
to Pantara. Private until shared; a stopped link never opens again, sharing again makes a new link. A suspended or removed company's
links read as not found.

## The API (item 75)

For a company's own software or an AI tool. Keys are made and revoked by the owner on `/settings/api` (Settings → Other AI tools),
shown once, kept as a hash, at most 10 live per company. A key acts as the owner who made it, while they are the owner and the company is
active or restricted. Money never moves through a key.

| Call | What it does |
|---|---|
| `GET /api/v1` | No key. The description an MCP client or a function-calling model reads: name, auth, rules and four tools (`pantara_send_work`, `pantara_get_work`, `pantara_list_work`, `pantara_list_fields`), each with its JSON-schema input and the HTTP call behind it. |
| `GET /api/v1/fields` | The fields open for posting, with their job types. |
| `POST /api/v1/work` | Send work: `{ title, description?, fieldId, jobTypeCode?, price ("500" or "500.50", whole units), currency, deadline? (YYYY-MM-DD), criteria: string[] }`. Kept as the company's draft (`api.sendWork`); posted to the Market at once (`jobs.post`, every posting rule) when the owner let the key post. `201 { id, state: "waiting_for_owner" | "posted", job? }`. An `Idempotency-Key` header makes a resend a no-op. |
| `GET /api/v1/work` | The work this key sent, newest first. |
| `GET /api/v1/work/{id}` | One piece: waiting for the owner, or the job's state in words, what was delivered, and once finished its receipt as JSON (asked, done by, checks, confirmed by, paid, result). Another key's work is 404. |

Auth `Authorization: Bearer pan_…` (401 otherwise). Rate: 600 requests an hour per key (`api.request`), 60 pieces of work an hour
(`api.send`), 20 keys made a day per company (`api.keys`); 429 with the reason. Every refusal is `{ error: { code, says, field? } }`.
`/api/v1/` is in `PUBLIC_ROUTES` (each route checks its own key).

## Tiers and words

`outcomes.share`, `outcomes.stopSharing`, `projects.allowCopy`, `projects.copyPlan` are proposals the owner confirms (commit).
`outcomes.setAccountsConsent`, `api.createKey` and `api.sendWork` are never the AI's; `api.revokeKey` is a money-tier proposal.

## Tests

`outcomes/__tests__/library.test.ts` (aggregation, thin groups, best doers, collection idempotent, anonymised, demo and direct kept out,
consent on and off, owner only), `outcomes/__tests__/share-copy.test.ts` (share on and off, a new link after a stop, only finished
milestones, copy switch, listing, Start from this plan with invites), `api/__tests__/api.test.ts` (keys shown once and hashed, owner
only, revoked keys refused, the description, draft vs posted, idempotent resend, another key's work not found, the receipt once finished).
