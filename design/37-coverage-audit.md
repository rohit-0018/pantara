# 37 · Coverage audit, 2026-11-29

Three read-only audits checked every source in the repo against the code on `main` (`dd98c93c`):
- the GEO spec (`docs/GEO_AI_Visibility_Builder_Specification.docx`, all 52 sections);
- the call asks of 7, 24 and 26 Nov (`design/calls/*-asks.md`, `2026-11-24-split.md`, the 26 Nov transcript);
- Kirill's five PDFs (Plans, Take Rate, Money Services, Capital Tab, Financial Incentivisations part 1).

Kirill's GEO page (a claude.ai doc, `BWcY7icAb83dVNW98XaFNJ`) is **not shared with this account** and has never been read. Its contents
are needed to finish the GEO comparison.

Status words: **Built**, **Partial**, **Missing**, **Waiting** (a client decision, `OPEN-ASKS.md` /
`questions-2026-11-27.md`), **Deviation** (recorded in `DEVIATIONS.md`), **Provider** (needs a contract or keys).

## What is built
- **GEO:** the evidence loop end to end. Brands, versioned prompts, runs on up to 4 models, raw answers, a rules pass and a validated
  classifier pass. Figures carry n, rule and range, and drill to their answers. Also sources and the citation gap, opportunities handed
  to the Studio, experiments, claims against facts, alerts, CSV, shared reports and the data-quality panel.
- **Calls:** about 85% of the asks across the three calls, item by item.
- **PDFs:** the fee arithmetic, the plan table and caps, request-to-take, Funded, competitions with one winner, the Capital entry checks,
  the raise fee, the investor plans, investor-only societies, browse-privately and the network routes.

## Fixed in the audit's first batch (2026-11-29)
- **GEO "Ranked first / top three"** now use the classifier's recommendation rank where it read the answer (§15.4-15.5). They used
  list order.
- **New figures:**
  - "When you are absent, a competitor is recommended" (§15.13);
  - mention share (§15.7);
  - own site read as a source (§15.9);
  - named but not cited (§15.10).
- **A run's brands are frozen at close** (0113, §34), so an old shared report no longer changes when a brand is edited.
- **One classifier version per answer** (§33), never mixed.
- **Per-engine table** (§29 section 4, P0 platform comparison).
- **"How far to trust this run"** now comes before the figures and actions (§6.1, §29 section 2).
- **Conversation titles** no longer carry the attached-files line.

## Build list, ranked (no client decision or provider needed)

| # | Item | Source |
|---|---|---|
| 1 | ✅ Built 2026-11-29 · GEO run-to-run diff: what changed between two runs of the same prompts, and whether it is beyond normal variation | GEO §6.3 |
| 2 | Experiments show every delta (named, recommended, own site cited), not only "named" | ✅ Built 2026-11-29 · GEO §25 |
| 3 | ✅ Built 2026-11-29 · GEO alerts for a factual error, a new cited source, and a blocked search crawler | GEO §28 |
| 4 | ✅ Built 2026-11-29 · GEO observe retries a 429/5xx/timeout with backoff, never for a "better" answer | GEO §39 |
| 5 | The answers explorer filters by topic and tone | ✅ Built 2026-11-29 · GEO §29 §13 |
| 6 | GEO reads a Pantara project's documents into facts and suggested questions; a brand project links to a project | call 7 Nov 16:50, 15:09 |
| 7 | ✅ Built 2026-11-29 · "All the site's markets" plus every known place pickable in the SEO check | call 24 Nov 30:41 |
| 8 | ✅ Built 2026-11-29 · Standard pieces a project lacks, greyed with Add or "We have it" (projects/ui/StandardPieces) | call 24 Nov |
| 9 | ✅ Built 2026-11-29 · A template's jobs in release phases: phase 1 (about 15) open, 2 and 3 folded; the plan keeps every job, so counts match | call 26 Nov 25:31 |
| 10 | ✅ Built 2026-12-09 · Cut card: the clipped goal line went (the card no longer repeats the objective, 2026-11-26), the title and notes wrap or open in full; a done cut says its key figures in one line (jobs Pantara AI makes, the Market work, weeks end to end; `keyFigures` in `studio/acts/plan.ts`, the board's own sums; the sum in whole units and against the budget when over it, after "Key figures:" so the card never reads a reason as a figure) | call 26 Nov 06:40 |
| 11 | ✅ Back was already off with nowhere to go (user 2026-11-24); the rail's logo now folds it (2026-11-29) | call 24 Nov |
| 12 | ✅ Built 2026-11-30 · A brick opened on a project's map by another company is counted once a day (0117; a posted one as a look at its job); Insights' Interest shows it | call 7 Nov 16:18 |
| 13 | ✅ Built 2026-11-29 · An overdue owed invoice pauses the work acts, with "paused" and "open again" notices (0114; narrowed, see DEVIATIONS) | Take-Rate §5.5 |
| 14 | ✅ Built 2026-12-09 · The person paying a hold in has passed the identity check (`payerChecked` in `money/acts/fund.ts`, on Fund, I have sent it and the escrow's terms), refused before any payment page or details are made | Take-Rate §8 |
| 15 | Buyer cancels alone after approval (fee kept, half to the worker); both agree (fee kept) | Take-Rate §5.9 |
| 16 | ✅ Drafted 2026-11-29 · `design/terms-draft-take-rate.md`, for counsel (not published) | Take-Rate §9 |
| 17 | ✅ Built: raise alerts (instant on Investor Pro, weekly on Investor), and the monthly Capital report (a notice on the 1st, plus a last-30-days line on Capital) | Capital tab |
| 18 | ✅ Built 2026-11-29: raise documents (0116; served to checked investors only), "Documents N of 3" on cards, "Checked by Pantara" on raises. The listing gate is a recorded deviation | Capital tab |
| 19 | ✅ Built 2026-11-30 · Investor: the watch list (saved raises). Investor Pro: stage, private note and reminder on a raise, /capital/pipeline by stage, a CSV export, and a daily reminder (0118) | Capital tab |
| 20 | ✅ Built 2026-11-29 · History windows by plan on Money's settled lists (0115 history_days) and a House accounting export (/money/export, Xero/QuickBooks columns) | Plans |
| 21 | ✅ Built 2026-11-29 · House posts up to 100 jobs from a CSV on Post a job; each row through jobs.post, each outcome shown (0115 bulk_post) | Plans |
| 22 | Milestones with running-total fees; up-front part released at approval; price raise and bonus | Take-Rate §1, §5.6-5.7, §7 |
| 23 | Short first-run tour of the Studio, Market and Money | call 24 Nov 16:09 |
| 24 | Stored GEO opportunity backlog (status, owner, effort, retest date) with a visible score formula | GEO §23-24 |
| 25 | Pantara Life matching (match stack, likes you, undo a pass) | Plans |

## Needs a decision or a provider (not built until answered)
- **Kirill:**
  - Insights framework (Q1);
  - competition rules (Q4, Q6);
  - photoreal images (Q7);
  - fee at posting (Q2);
  - introduction rule (Q5);
  - auto-approval after 3 days (Q3);
  - paid societies' price range and split timing (Q10);
  - edit price (A1);
  - Merge (A6);
  - funding from money coming in (A2);
  - Pro and Lite modes (what each plan gets).
- **Rohit:**
  - Stripe keys (Identity, Payments, Connect, Billing);
  - `ENGINE_MODEL_CHOICES` for Opus and the newer models.
- **Providers:** native OpenAI, Gemini and Perplexity adapters for GEO (OpenRouter covers the models today), Search Console and GA4,
  Escrow.com, Stripe Tax, Xero and QuickBooks.

## Loose ends found
- `design/calls/2026-11-26-call-asks.md` marks C16, C17 and C18 Open; they are built (sold bricks, project Insights, drag to re-link).
- The credits "pipe" Kirill asked to keep (26 Nov, 40:47) was replaced on 2026-11-25 without a `DEVIATIONS.md` row.
