# Pantara — design folder

This folder is the working design for the Pantara build. It is written for two readers:
the people on the project and the AI that will build autonomously from it. Every claim in
here is either (a) traced to a source document, (b) traced to a file:line in the inherited
code, or (c) marked as a decision with its reasoning in `14-decisions.md`.

Read in this order the first time:

| # | File | What it settles |
|---|------|-----------------|
| 01 | `01-sources.md` | Which documents rule, in what order, and the scope boundary |
| 02 | `02-inherited-audit.md` | What the handed-over code really does, proven by running it |
| 03 | `03-architecture.md` | The system shape, stack, folder layout, the act contract |
| 04 | `04-domain-model.md` | Entities, state machines, the score, the glossary |
| 05 | `05-data-model.md` | Every table, constraint and index |
| 06 | `06-modules.md` | The 28 modules, each traced to spec lines, with acts/queries/events/tests |
| 07 | `07-security.md` | Auth, sessions, authorisation helper, rate limits, input caps |
| 08 | `08-payments.md` | Ledger, held funds, rails, fee, invoices, regulatory boundary |
| 09 | `09-ai.md` | The decision-engine port, Claude adapter, metering, provenance, swapping models |
| 10 | `10-platform.md` | Environments, migrations, backups, logs, CI gates, deploy |
| 11 | `11-ui-system.md` | The design lock we keep, the component port list, what every screen owes |
| 12 | `12-plan.md` | Four weeks, module order, acceptance per week |
| 13 | `13-review.md` | The live-conditions review: failure modes, races, load, risk register, open questions |
| 14 | `14-decisions.md` | ADR log |
| 15 | `15-copy-backlog.md` | The voice audit's open items with their proposed sentences; closed 2026-10-15 |
| 16 | `16-audit-3.md` | Third adversarial SPEC audit: six MUSTs and fifteen SHOULDs, all done |
| 17 | `17-clarity-review.md` | The clarity brief: what each screen is for and whose move it is; ten ranked changes and their state |
| 18 | `18-scope-audit.md` | The scope deliverables audit (68 of 83 proven) and what closed the rest |
| 29 | `29-studio-chat.md` | The Studio as a conversation: every act a tool, tiered; writes are proposals the member confirms |
| 30 | `30-engine-flow.md` | How the engine turns a goal into jobs, as one flowchart (for the client's partner) |
| 31 | `31-studio-as-claude.md` | The Studio as Claude: the target architecture, the gaps against Claude, the order, and the switches |
| 32 | `32-templates.md` | Templates: researched plans used through their own questions, fitted by rule, opened as a project with the Studio saying what changed |
| 33 | `33-studio-e2e.md` | The Studio end to end: 16 browser scenarios and 28 evals against the real model, what they found, and private (TEE) models |
| 35 | `35-project-cycles.md` | The project page cycle by cycle: each side of a project told from the same facts |
| 36 | `36-geo-spec.md` | The client's GEO / AI visibility specification against what Pantara has, its ties to Pantara, and the build order |
| 39 | `39-venture-brief.md` | The venture brief: one living document per project, proposals Pantara AI makes and the owner accepts, what reaches pieces and hired workers |
| 41 | `41-activity.md` | The activity record: Studio turns, pages and clicks (with the person only under analytics consent), read at /ops/activity, kept 180 days |
| 48 | `48-money-profit.md` | Money & profit: where each number comes from, the estimates form, and the formulas for break-even, weeks of cash left and profit per item |
| 55 | `55-outcomes-sharing.md` | The outcomes library, receipts for every finished brick, copying a real plan, shared results and the API for other AI tools: tables, jobs, reads, calls |

The coding guideline that every change must follow is at the repo root: `GUIDELINES.md`.
`CLAUDE.md` at the root points the AI at both.

## Status

- 2026-10-13: folder created from a full read of both PDFs, the 91 handover notes, the
  audit, the code, and a runtime walk of the inherited app on local (see 02).
- 2026-10-13: repo restructured (prototype → `legacy/`), kernel + `accounts` + `companies`
  built with 36 tests on real Postgres, first pages live on :3000; join → verify → settings
  driven in a browser.
- 2026-10-14: week 1 complete on local: `verification`, `admin`, `support`,
  `notifications`, `public`/`records` reads, worker, backups + restore drill, demo seed,
  53 unit/act tests, 6 Playwright journeys on a production build, CI workflow and Vercel
  cron written. Motion+ decided: keep the shim (ADR-003). See `walkthroughs/week-1.md`.
- 2026-10-14 (later): weeks 2–4 built on local and committed: jobs, money, projects,
  prices, Studio, records + score, vouches, messages, directory, network, pairs, societies,
  feed, reports and appeals, race, search, assistant, premium, SEO scan; migrations 0001–0007;
  113 unit/act tests; 19 Playwright journeys on a production build (weeks 1–3 and the
  every-screen pass); perf budget met; `design/TRACE.tsv` generated. See
  `walkthroughs/week-4.md` for what is proven and what waits on host access.
- 2026-10-14 (audit pass): SPEC and SCOPE audited bullet by bullet; 30-odd gaps and defects
  built and tested the same day (migrations 0008–0011; 128 tests; 26 journeys; `seed:local`
  and a lived-in `seed:demo`). Open items are in `DEVIATIONS.md`, each with who decides.
- 2026-12-07 (hamilton/uilatest, PR #55): Societies, Money, Plans and Capital redrawn in one house look (ringed cards, a side
  column, chips in words); read-only additions `raiseTallies` and `card_bg` on Money's rows. See 06 under each module.
- 2026-12-08 (same PR): ten more pages in that look, no explainer text (help behind an "i"), title-only empty states, the motion
  inside a page (`PageMotion`), charts that play once seen, the Pantara mark in shared moments, the job page's price card redrawn,
  the person profile finished with samples, Studio failures in one line with Try again, four Standard card animals (migration
  0128). Rules in 11 "The rounds of 2026-12-07 and 2026-12-08"; five DEVIATIONS rows dated 2026-12-08.

## Conventions in this folder

- Spec lines are referenced as `SPEC §<section> · <bullet n>` where sections are the
  headings of `docs/Spec Document Demo.pdf` and bullets are counted from 1 inside the
  "A member should be able to" list (prefix `U` for the "Underneath" list, e.g.
  `SPEC §Vouches · U3`).
- Scope lines are referenced as `SCOPE p<page> · <row>` from
  `docs/Pantara_Scope_and_Timelinefinal.pdf`.
- Inherited code is referenced as `legacy:<path>:<line>` (the inherited tree is kept at
  `legacy/` in this repo, see 03).
- [19 · The cut format](19-cut-format.md) — one shape for templates, the model and the plan; the template bar; what the model is given.
- [20 · QA round of 2026-10-16](20-qa-2026-10-16.md) — the team's sheet verified row by row, with the cause and the fix for each.
- [42 · Contacts, the umbrella CRM](42-contacts-crm.md) — Kirill's chat of 2026-12-03 as ten requirements, what is built for each and what waits on whom.
- [43 · Live QA of 2026-12-10](43-qa-2026-12-10.md) — the live check after PR #59, bug by bug: cause, fix, test.
- [44 · Status report of 2026-12-11](44-status-report-2026-12-11.md) — a tester's twenty bugs on the live site: cause, fix, test, and what waits on whom.
- [45 · Release test suite](45-release-test-suite.md) — the live-site cases to run after a large change (payments, privacy, Studio, projects, site checks), with the last round's result.
- [46 · Standing orders, budget pots and approval limits](46-standing-orders.md) — the 2026-12-07 ask as a design for Kirill and Jamie to agree: three parts, what can be built now, six questions.
- [47 · How Upwork lets outside AI agents hire people](47-agents-hiring-research.md) — the 2026-12-07 research: what Upwork's MCP server lets an agent do, the person-confirms rule, and a suggested Pantara door for outside assistants, with three questions
- [50 · Briefs and alerts](50-briefs-alerts.md) — Checklist 38, 39, 61: the weekly and daily brief per project, every line linked to its source, the alert switches (late job, pot at 80%, website down, Rule crossed live; cash and reviews waiting on a connector), in the app, by email and on Telegram
- [49 · Switches, not paywalls](49-switch-credits.md) — Checklist 43-44: each switch's rough monthly credits shown once before it first goes on, the 80% warning once a month, a top-up asked for or background AI work paused, checked only before a run starts.
- [51 · The project page as a business](51-project-page.md) — Checklist 36-53: briefs at the top, the to-do list, the plans map and plan pages, ideas with Do it, who is on it, the business memory, repeating plans, receipts and bricks you sell.
- [54 · Pantara AI's guardrails](54-ai-guardrails.md) — Checklist Part 5 items 54-58, 62-65: the daily watch, sureness and "couldn't read", acting within the owner's rules, what it never does checked on the server, its action log with undo, background work, one routing table for models and reused check results.
- [55 · Outcomes, receipts, copying, sharing and the API](55-outcomes-sharing.md) — Checklist 60, 67-68, 72-75: every finished brick kept once with its cost, time, doer, checks and measured result; the anonymised library the Studio, Pantara AI and Ideas read; a receipt for every finished brick; starting from a real plan; results shared by link; keys and calls for other AI tools.
- [58 · Two cards per person, Pantara Life's questions, project roles](58-cards-roles.md) — Checklist 78-79, 82-83, 96-97: the work card and the social card on one identity check and trust score, each line with its own audience; the six skippable first-time questions and the drafted card; owner, manager, member, viewer and invited company on a project, in may() and in the query
- [52 · Routing: where each job is offered](52-routing.md) — Checklist 49-51, 55: the seven steps in order (Capital tab, your to-do list, Pantara AI, your team, people you know, your choice, the Market), the 48-hour wait and move, licence gating, changing the route, team work without a fee or a score, and suppliers brought in by email.
- [53 · Ready jobs](53-ready-jobs.md) — Checklist 52-54, 59: the readiness check before work reaches a person, the "Ready to work" panel, the owner's tick on the terms (who, when, which version; a Rule's tick carried to each job it posts), and Pantara AI buying work: shortlist with reasons, approval within the pots, chasing, the delivery check, release, and the 3-day automatic approval.
- [57 · Industries, fields of work and the new sign-up](57-industries-fields.md) — the client's 20 industry brackets with their SIC, NACE and NAICS codes, 13 field brackets, Capital and Introductions retired, one list everywhere, and the five-step sign-up with links and Said by them.
- [56 · The Trust Score in four parts, claims and vouches](56-trust-claims-vouches.md) — Checklist 69-71 and 84-88: the four parts and their caps, what takes points off, one score everywhere, every line a claim with its mark, confirmations with a checkable link, recommendations (3 a field), asking, and the false-vouch penalty.
- [59 · Synergy](59-synergy.md) — Checklist Part 6 items 89-95: what it reads, the supply map, needs and partner pairs as data, the seven kinds of link with direction, reasons and strength, where links show (adding someone, profiles, projects, societies, the Market, Capital, Pantara Life, the weekly brief), and its rules: privacy, fairness, not for sale, learning, quiet.
