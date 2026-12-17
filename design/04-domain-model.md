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

### Vouch and claim (rules 6, 0165; design/56)
A **claim** is one line on a work card, a social card or a company page, with a mark: Said by them (grey, never scored),
Confirmed by people, Proven on Pantara (a job both sides confirmed), Checked officially (a register, a work email, a
closed raise). A licence or a directorship is marked only by the register. A **vouch** is either a `confirmation`
(one claim, how the voucher knows it, and the link that makes them someone who can know: `receipt`, `same_company`,
`at_company`, or none, "a contact says") or a `recommendation` (praise in a field, only with a link, at most 3 live a
field, the oldest `superseded` and read as Replaced). A voucher is always named; self and own-company vouches are
refused by the act and by `vouches_not_self`. `vouch_asks`: `open → confirmed | corrected → used | declined | withdrawn`;
a declined ask reads as open to its asker. An `offered` vouch from before 0165 is still answered by confirm or ignore.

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

## The score (0–100, public; SCOPE p4 "designed to resist gaming"; rules 6, Checklist 69-71)

Four parts, then points off; nothing a company says about itself counts (design/56 has the full rules):

| Part | Max | Earned by | Source rows |
|------|-----|-----------|-------------|
| checked officially | 25 | email 5; identity 10 (individual) or 6 + company register 4; a work email at the company's own domain 4; a licence the register shows 3; a closed raise 3 | `persons`, `identity_checks`, `companies.website`, `claims.official_by` |
| confirmed by clients | 40, or 60 for a member who posted fewer than 3 confirmed jobs | `round(cap × max(0, (q05(α,β) − q05(2,2)) / (1 − q05(2,2))))`, α = 2 + Σ 1/k per confirmed job by a verified client (k = nth job with that client), β = 2 + failures | `jobs`, `events` |
| confirmed by people | 15 | each live claim confirmed with a link counts once, 3 × the strongest voucher's weight (0 unchecked; 0.25 + 0.75 × score/100) | `claims`, `vouches` |
| paying on time | 20 | share of confirmed jobs posted paid within 3 days, from the third | `holds`, `jobs` |

Points off, for a year: upheld reports 5 each (20 most), a job withdrawn after another company asked to take it 3
(15), cancelling alone after approving a worker 5 (15), a raise taken down 10 (20), vouching for a line proven false
(the points it gave); an invoice past due counts 5 (15) while it stays unpaid. Every recompute that changes the value
writes `score_history` with the event that caused it; `SCORE_RULES` = 6, and the first recount under it writes a
"rules changed" row. One score everywhere: every screen reads `companies.score` (`core/score-read.ts`).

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
