# 54 · Pantara AI's guardrails

Checklist Part 5 (2026-12-17), items 54-58 and 62-65: what Pantara AI watches, how it thinks, how it acts within the owner's rules, what
it never does, and how it runs in the background and cheaply. Item 57 (ideas) is design/50-project-page's Ideas; item 53 (memory) and
59-61 and 66 are other people's. Migration 0163. Tests: `src/modules/agent/__tests__/guardrails.test.ts` (16 tests), plus the Rules
tests changed for "couldn't read".

## One guard every AI action passes (items 58, 62)

`src/core/agent/guard.ts` is the single server check. Every path where Pantara AI acts calls it:

| Path | Mode | Where |
|---|---|---|
| A tool run at once in the Studio (a draft only the company sees; the free check before a run) | `ai`, listed | `agent/catalogue.ts` `callTool` |
| A card drawn for a person to confirm | `card` | `callTool`, before `propose` |
| A person's press on a card | `yes`, with the presser's role and the managers' limit | `core/agent/proposals.ts` `confirmProposal` (`guardYes`) |
| A Rule that starts its work | `ai`, listed when the owner set it to start, within the pot, sure when read from a finished check | `studio/acts/rules.ts` `postRuleWork` with `__auto` |
| A repeating plan's new jobs | `ai`, listed when the owner switched it on, within the pot | `studio/jobs.ts` `studio.repeatPost` |

The never-does classes, each a list of acts:

| Never does | Acts | On its own | With a yes |
|---|---|---|---|
| Sign for the owner | terms, consent, escrow terms, vouches, licence confirmation, hand-over | refused | an owner's yes only |
| Spend or move money beyond the limits | posting, accepting, confirming, funding, bonuses, payouts | refused, except a Rule's work and a repeating plan's jobs within the pot (`ALONE_MONEY`) | an owner's; a manager's only up to `company_limits.managers_up_to_minor` (0 until the owner sets it) |
| File legal or tax documents | verification, record documents, licence declaration, appeals, disputes; and any future act named `file…`, `submit…`, `…Tax…`, `…Vat…`, `…Filing…` | refused | an owner's yes to that exact document (the card's input hash is checked before it runs) |
| Hire or fire staff | invite, decide a join request, remove, change a role | refused | refused: tier `never`, Team is the owner's own screen |
| Anything that cannot be undone | every delete, cancelling a job or a subscription, dismissing a held message | refused | an owner's yes only |

On its own it also refuses anything it is not sure of (`sure` below high) and anything not on the allowed list. A refusal is the act's
plain sentence, never a code. `tests/unit/agent-tiers.test.ts` and the guardrails test hold the tiers to it: nothing it never does alone
is a draft, and staff acts are never reachable.

Starting settings (item 58): the approval limit is the pot's per-item limit, 0 until the owner sets it, so Pantara asks before every spend
(`project_pots.ask_above_minor`, 0145); a Rule starts work only when the owner switched it to Start (0146); a repeating plan posts its new
jobs only when an owner switches it on (`studio_plans.auto_post`, 0163, act `projects.setRepeatPosting`, owner only, `plan.autoPost`);
managers set pots and Rules only within the owner's limit (`company_limits`, 0145). Held back, the work waits on the to-do list with the
reason (Rules: "Approval"; repeating plans: the new `repeat` item), one tap from the plan.

## The action log and undo (items 62, 64)

Every action is an `ai.acted` event in the one event log (no separate table; item 64), written by `core/agent/ai-log.ts` in the caller's
transaction: Pantara AI is the actor (the company, no person), the subject is the project when there is one, and the data holds what it did
in a line, what allowed it (`{ by: "rule", rule }`, `{ by: "yes", personId }` or `{ by: "own" }`) and the undo where one exists (the act and
its inputs: withdraw the job posted, delete the plan made from nothing, unshortlist, unshare, unpin…). `agent.undoAiAction` runs that act as
the person pressing, through its own gates, once (an advisory lock and an `ai.undone` event beside it). The project page shows the log as
the **What Pantara AI did** fold (`#ai-log`) with Undo; Activity shows the same rows with **Pantara AI** as who did it. Notifications of a
repeating plan's own posting link to the log.

## Watches and thinks (items 54-56)

`agent.watch` runs daily at 06:45 London from the queue, a batch of projects a step, once per project and day (`ai.watched` event).
It reads, per project and its company only: the newest website check of the project's site, the newest AI answers (`seo.ai_checked`), the
Google profile from the business check, which socials are connected, and the plans' success measures against their recorded results and
the money model's weeks of cash. Bank and bookkeeping say "Not connected": they come through Xero or QuickBooks, not built yet. Each source
reads Read, Couldn't read, Not connected, Old (past its stale age in `core/fresh.ts`) or Connected with no numbers yet.

`agent/watch.ts` (pure) thinks: each goal's number against its result, with the units checked before they are assumed the same (same:
sure; different: fairly sure; no number or no result: not sure, and nothing is guessed); failing website checks (sure only when fresh and
more than one); a site it could not read (not sure, nothing claimed); AI answers below 30% as an opening; weeks of cash from estimates (not
sure). The fold **What Pantara AI watched** (`#ai-watch`) shows it. The watch acts on nothing.

"Couldn't read" (item 55.5, the Bettys case of item 56): a scan stopped by a bot-protection page, an error page, a timeout or a site that
is not there is shown on the website checks as a calm **Couldn't read** card ("This is not a finding about your site, and nothing is acted
on from it"), not "The scan failed"; only Pantara's own fault (quoted with its code) is a failure (`seo/report.ts couldntRead`). A site
that could not be read no longer crosses a site Rule (`projects/rules.ts crossedOf` returns null), so no work is started from it; one that
blocked the check raises no "website down" alert either (`seo.site_checked` carries `blocked`).

## Background work (item 63)

Each runs from the Postgres queue with retries (`core/jobs.ts`: exponential backoff, up to `max_attempts`), never from an open page:
weekly and daily briefs (`projects.weeklyBriefs`, `dailyBriefs` → `projects.brief`), alerts (`projects.alerts`; the instant ones in the
transaction that found them), Rules (`studio.ruleStart`), repeating plans (`projects.repeatPlans` → `studio.repeatPost`), re-checks
(`seo.watch`, `seo.weekly`), the watch (`agent.watch`), and jobs waiting on Pantara AI (`studio.postHeld`, `studio.aiWork`'s queued
backstop). The client's "jobs that wait on Pantara AI only post while this page is open" was closed by `studio.postHeld` before this; the
remaining in-page timers (`useWorkLive`, `MadeHere`, `StudioChat`) only read progress and start nothing. A test holds each kind to a
registered handler and a schedule.

## Built to run cheaply (item 65)

`core/engine/routing.ts` is the one table: each kind of task names a tier (best: planning and made pieces; chat: the Studio turn; site;
cheap: answers, drafts, sizing, assessing deliveries, site critique, suggestions, photo fit, reading a document, the watch), each tier a
model from the environment. Every engine call asks `modelFor(kind)`; a test fails if an engine file names a model variable itself. A
member's own pick in the Studio still wins where they choose.

`core/fresh.ts` says how long a result is good for. The weekly website re-check skips a site checked in the last 3 days, and the weekly
AI answers skip a project answered in the last 3 days (no credits spent twice); the watch reads the newest result and says when it is old.

Each business's data stays its own: every read of the log and the watch filters on the company in SQL, the undo finds only the company's
own action, and a test checks another company sees and undoes nothing. Money stays bigint minor units with its currency; a limit in
another currency than the amount is treated as over it.
