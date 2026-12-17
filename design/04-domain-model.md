# 04 · Domain model

## Vocabulary: prototype word → product word

The client's SPEC uses plain words. The prototype uses its own. The product uses the
SPEC's words in code and the prototype's words only where the client has seen them on
screen and SCOPE keeps them (brick, block, Race, Wire, Societies, Studio).

| Prototype | Product (code, tables) | On screen |
|-----------|------------------------|-----------|
| brick | `job` | "job" (SCOPE p6 figure says "brick" in a code `TK-0948`; the job code keeps a prefix, the noun is "job") |
| block | `project` | "project" |
| venture | — (dropped; SPEC has no venture; a project has an owner company) | — |
| cut / Workshop / Studio | `studio_plans` (a decomposition) | "Pantara Studio" |
| tick | `confirmation` (one per side) | "confirm" |
| held (state) | `accepted` | "Held" stays as the state label on screen (SCOPE Figure 6 shows Open · Held · Delivered · Both ticked · Settled) |
| verified (state) | `confirmed` | "Both ticked" |
| settled | `paid` | "Settled" |
| returned | `handed_back` | "Handed back" |
| standing | `standing` (the Beta figure) | shown inside the score breakdown |
| trust score | `score` (0–100, public) | "Score" |
| member (a company) | `company`; a human is a `person` | "company", "you" |
| record | `record` (the company's public history) | "My Record" |
| society / room | `society`; a chat is a `conversation` | "Society", "room" |
| the Wire | `feed` | "The Wire" |
| the Race | `race` | "The Race" |
| Analyst | `assistant` | "Pantara Analyst" |
| the Inbox | `messages` | "Inbox" |
| pair page | `pairs` | "Together" |
| credential (export) | `credential` (shareable, checkable) | "credential" |
| registration (SRA/FCA) | `licences` (confirmed by another) | "licence" |
| house / operator tier | `plans` (`standard`, `operator`, `house`) | "Premium" |
| operator (staff) | `person.is_operator` | never shown |
| consideration kinds | `payment_terms` on a job | "pays in" |

## Entities (owner module in brackets)

- **person** [accounts]: email, password hash, verified_at, 2FA, state, settings.
- **company** [companies]: the account that posts, holds, is scored. Has a `handle`
  (vanity address), fields of work, documents, visibility choices, plan.
- **membership** [companies]: person ↔ company with role `owner|manager|viewer`.
- **session / device** [accounts]: a row per login with device name, ip hash, last seen.
- **invite** [accounts]: a link with cap, used count, and the companies it produced.
- **identity_check** [verification]: dated row naming who checked it, result, provider.
- **licence** [records]: a document + a confirmation row by somebody else (DB-enforced).
- **job** [jobs]: the unit of work (state machine below), with criteria, visibility scope,
  payment terms, deadline, code.
- **job_event** = `events` where subject is a job [core].
- **counter_offer**, **job_question**, **job_invitation**, **job_template**, **job_draft** [jobs].
- **project** [projects]: ordered jobs with dependencies and members with parts.
- **studio_plan** [studio]: a stored decomposition before posting.
- **vouch** [vouches]: both parties, field, year, state.
- **score_history** [records]: every score change with the event that caused it.
- **conversation / message / request** [messages]: conversations (direct, job room,
  society room), messages, held messages, requests (introduction, offer, invitation).
- **post / reply / quote / like / topic_follow** [feed].
- **society / society_member / society_application / society_door** [societies].
- **report / appeal** [moderation]: one queue with states, owner, decisions.
- **notification / notification_pref** [notifications].
- **saved_job / saved_search / shortlist / price_alert / saved_view** [market, directory, prices].
- **hold / ledger_entry / payment / payout / invoice** [money].
- **plan / subscription / credit_ledger** [premium].
- **terms_version / terms_acceptance / consent** [terms].
- **fault / admin_action** [admin].
- **mail_outbox, jobs (queue), schedules, files** [core].

## State machines

### Job

```
                    ┌──────────┐
   save draft ───▶  │  draft   │ ──post──▶ ┌──────┐
                    └──────────┘           │ open │ ◀──────────────┐ re-post
                                           └──┬───┘                │
      edit (while nobody holds) ⟲             │                    │
      withdraw (reason) ──────────────────▶ withdrawn ─────────────┘
      expire (deadline passed, nobody holds) ▶ expired ────────────┘
      counter-offer (rows, not a transition)  │
                                   accept     │  (holder set, atomic)
                                              ▼
                                        ┌──────────┐
   hand back (before starting, reason) ◀│ accepted │  "Held"
   hand on (poster agrees) → holder=new │          │
                                        └────┬─────┘
                                   deliver    │
                                              ▼
                                        ┌───────────┐
                                        │ delivered │ ──dispute (poster, reason)──▶ disputed ──decision──▶ confirmed | handed_back | split
                                        └────┬──────┘
                        confirm (each side)   │   (confirmations table; state flips when both rows exist)
                                              ▼
                                        ┌───────────┐
                                        │ confirmed │  "Both ticked"
                                        └────┬──────┘
                       release of held funds  │  (money module listens to job.confirmed)
                                              ▼
                                        ┌───────────┐
                                        │   paid    │  "Settled"
                                        └───────────┘
```

States: `draft, open, accepted, delivered, confirmed, paid, withdrawn, expired, handed_back,
disputed`. `handed_back` is terminal for that job row; re-post copies it to a new `open`
row linked by `reposted_from` (SPEC §Posting · 9). Every transition is an act, writes an
event, and is guarded by `SELECT … FOR UPDATE` on the job row so two accepts cannot both
succeed (SPEC §A job · U2) — proven by a concurrency test that fires 20 accepts at once.

While `open`, a job is offered along its route (design/52): `route` is the step now (team, people the owner knows, the owner's
choice, the Market; a contest or a raise is its own), `route_next` what is still to try, `route_until` the end of its 48-hour wait.
Team work (step 4) goes `open → confirmed` by `jobs.teamDone` with no holder and no money: it emits `job.team_done`, never
`job.confirmed`, and `core/settled.notTeamWork` keeps it out of every figure and the score.

Criteria ("what done means") are a `jsonb` column fixed at posting; edits before
acceptance write history events; after acceptance they are frozen (SPEC §Posting · 2).

### Counter-offer
`proposed → accepted | refused | withdrawn | superseded`. Accepting writes the new price/
deadline onto the job and accepts it in the same transaction.

### Project
Derived, never stored: `forming` (no job accepted), `running`, `blocked` (a step waits),
`done` (all jobs confirmed or paid). Dependencies are rows `(project_id, job_id,
depends_on_job_id)`; inserting one runs a cycle check in SQL (recursive CTE) and refuses.
A step is **unblocked** when all its dependencies are `confirmed|paid`; the transition
raises `project.step_unblocked` → notification to the holder (SPEC §Projects · U2).

### Vouch
`offered → confirmed | ignored | withdrawn | superseded`. Invisible to everyone while
`offered` (SPEC §Vouches · 2). `ignored` is never surfaced to the offerer. `superseded` when
the pair later confirms a real job. One vouch per ordered pair, monthly ceiling per company
(both enforced by unique index + act check). The score never reads vouches, and a test
proves it (SPEC §Vouches · U5).

### Society application
`waiting → admitted | refused` (decision names who). Automatic doors admit in the same act.
Door kinds are data: `open`, `score_min`, `field`, `invite`, `vote` (threshold of member
votes). A new door kind is a row in `door_kinds` + an evaluator registered by name, so the
evaluator is code but the configuration is data (SPEC §Societies · U1). The gauge and the
door read the same number: `score` from `companies.score` (SPEC §Societies · U2).

### Report / appeal (one queue)
`open → in_review → decided (upheld|dismissed) → appealed → appeal_decided`. Owner is an
operator person. Every transition is an `admin_actions` row (immutable) naming the actor.

### Member (company) state
`active → restricted | suspended → active`; `removed` is terminal. Each transition records
a reason shown to the company (SPEC §Administration · 5).

### Person state
`active → deletion_requested → deleted` (job-driven; completed work retained on the company
record per terms; personal fields nulled).

### Hold (money)
`pending → held → released | refunded | split | frozen` (frozen while a dispute is open).
See 08.

### Invoice
`draft → issued → paid | void`. Issued from `job.paid` automatically.

### Identity check
`started → passed | failed | expired`, with `checked_by` (provider id or operator person) and `checked_at`.

## The score (0–100, public; SCOPE p4 "designed to resist gaming")

Ported from the prototype's founder-approved shape (`legacy:src/lib/trust.ts`,
`legacy/BRIEF-28.md`), with the fourth component now real:

| Component | Max | Earned by | Source rows |
|-----------|-----|-----------|-------------|
| identity | 20 | email proven 8; identity check passed 12 (person) or 6 + 6 entity check (company) | `persons.verified_at`, `identity_checks` |
| profile | 30 | six grounds × 5: description, location, fields, licence confirmed by another, a document, a personal profile | `companies.*`, `licences`, `files` |
| delivery | 50 | `round(50 × max(0, (q05(α,β) − q05(2,2)) / (1 − q05(2,2))))` where α = 2 + Σ(1/k per confirmed job, k = nth job with same counterparty), β = 2 + failures (handed back after start, disputes decided against) | `jobs`, `confirmations`, `events` |
| paying | 25 | on-time release of held funds after confirmation: 25 × (paid within 3 days / confirmed jobs posted), min 3 jobs else 0 | `holds`, `jobs` |

`score = min(100, identity + profile + delivery + paying)`. Starts at 0. Self-supplied
facts cap at 50. Vouches never enter it. Every recompute that changes the value writes
`score_history(company_id, at, score, components jsonb, cause_event_id)` (SPEC §Company
record · U6) so "what moved it" is a query, not a guess. Recompute is triggered by the
events that can move it (job.confirmed, job.handed_back, dispute.decided, identity.passed,
profile.changed, licence.confirmed, hold.released), inside the act's transaction.

"Resist gaming": repeat counterparty weight 1/k, failures count fully, a company cannot
confirm its own work (DB check: `confirmations.by_company_id <> jobs.company_id` for the
holder's row and `<> holder` for the poster's row), concentration shown on pair pages
(SPEC §Two companies · 5), vouches outside the score, and a minimum of 3 paid jobs before
the paying component counts.

## Fields and job types

`fields(id, code, name, gloss, open, requires_licence_kind)` seeded from the prototype's
12 (PR, SC, FE, TK, IN, LE, RS, DS, GR, CM, CP, IT). `job_types(code, field_id, name)` seeded
from the 44 registry types. Both are editable by operators; the "launch focus across
industries" input (SCOPE §09) adds rows, not code.

## Money type

All amounts are `bigint` minor units with a `currency` (`GBP`, `EUR`, `USD`, `USDC`).
Formatting uses the viewer's settings at render (SPEC §Settings · U3). Prices on jobs
carry their currency; market statistics are computed per currency and never mixed.

## Identifiers

- Internal: `uuidv7` everywhere (time-ordered).
- Public codes: jobs `J-<field><5 base32>` e.g. `J-PR7F3KQ`, projects `P-…`, invoices
  `INV-<year>-<n>` (sequence per year), faults `PT-<6 base32>`. Minted inside the
  transaction from a `sequences` table row locked `FOR UPDATE` — never `max()+1`.
