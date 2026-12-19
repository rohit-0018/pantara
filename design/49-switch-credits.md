# 49 · Switches, not paywalls (Checklist 43, 44)

> Anything that runs by itself is a switch: monitoring, Rules, repeating plans, the daily brief, alerts and "act within my limits".
> They come with House and all draw on the monthly credits of the company's plan. (1) The first time a switch goes on, show roughly
> how many credits it will use. (2) At 80% of the allowance, warn once. (3) After that, top up automatically if the owner allowed it;
> otherwise pause AI work that isn't urgent. (4) Never stop in the middle of a task. Why: nobody should hit a payment step for every
> small task.

## Where it lives

| Part | File |
|------|------|
| Catalogue, sums, standing, 80% check, gate, first switch-on | `src/core/switch-credits.ts` (kernel: the handlers that start a run live in several modules) |
| The catalogue for pages and other switch builders, the top-up to-do | `src/modules/projects/switches.ts` (re-exports the kernel's names) |
| The credits line beside a switch | `src/ui/CreditsLine.tsx` (`<CreditsLine kind line />`, `firstConfirm(line)`) |
| The owner's setting | `premium.setAutoTopUp` (`src/modules/premium/acts/top-up.ts`), shown as "When credits run low" under Credits on Plans (`premium/ui/AutoTopUp.tsx`, `#top-up`) |
| The 80% sweep | `projects.creditWatch` (`projects/jobs.ts`), every 10 minutes (`scripts/seed-system.ts`) |
| Storage | `company_credit_settings` (auto top-up, monthly cap, month warned, month a top-up was asked for and its size); `switch_firsts` (first time each kind went on). Migration 0159. |

## The catalogue: roughly how many credits a month

`switchCredits(kind, ctx)` is what one run costs × runs a month, rounded up so it is never under-said. One run's cost is the
`credit_prices` of the credit kinds that run charges, read from the code that charges them; `ctx.prices` is the price list
(`creditPricesOf`), and `switchCreditsFor(q, companyId, kind, ctx)` reads it, with nothing when the company's own model key pays.

| Kind | Name | One run | Runs a month |
|------|------|---------|--------------|
| `site_watch` | Website check every week | 0: a weekly scan is made with `credits: 0` (seo.watch; scans are House's) | 52/12 |
| `ai_answers` | AI answers every week | questions × assistants × repeats × (`ai_visibility` + `ai_visibility_assess`), as `startRun` quotes | 52/12 |
| `rule` | A Rule | 0: it reads the weekly check that already ran | 52/12 |
| `repeating_plan` | A repeating plan | its pieces' credit kinds (`ctx.pieces`, default one `ai_work_std`) | 52/12, or `ctx.runs: 1` for monthly |
| `daily_brief` | Daily brief | one `answer` | 30 |
| `alerts` | Instant alerts | 0: no model call | 0 |
| `act_within_limits` | Act within my limits | `answer` to decide + `ai_work_std` to do it (`ctx.pieces` replaces) | 52/12 (about one move a week) |

At today's prices: five questions on one assistant is about 22 a month; a daily brief 30; a weekly one-piece repeating plan 44;
act within my limits 48. House gives 5,000 a month.

## 1 · The first switch-on

`creditsLineOf(companyId, kind, ctx)` gives `{ name, monthly, first, left, allowance, paused }`. While `first` (no `switch_firsts`
row for the company and kind), `<CreditsLine>` says "AI answers every week uses about 5 credits a month from the 5,000 your plan
gives each month (4,980 left now)", and `firstConfirm(line)` makes the switch's button ask once before it goes on. The act that
switches it on calls `markSwitchedOn(tx, companyId, kind, personId)` in its own transaction, so the line is shown once.

Wired today: the project's Monitoring (website check, AI answers: `seo/project-watch.ts` adds `lines`, `seo/ui/ProjectWatch.tsx`
shows them and asks once) and Rules (`rulesOf` adds `credits`; `Rules.tsx` shows it under "Add a Rule"). The acts that record
the first switch-on: `seo.watchSite`, `seo.setWeekly`, `projects.setRule` (a new Rule), `projects.switchRule` (on). The daily
brief, alerts and repeating plans are built elsewhere; they call the same four functions with their kind.

## 2 · The 80% warning, once a month

Used is the plan's monthly allowance less what is left (`creditsAvailable`, the ring's own figure). At 80% or more,
`checkAllowance(companyId)` writes `warned_month` and tells each **owner** (`notifyCompany`, roles owner, category system, kind
`credits.warned`): in the app, and by email as their notice settings say (each, by default). It runs under an advisory lock,
so two checks at once warn once; it is asked by the 10-minute sweep (companies with a spend this month not yet warned, paged by company id so every one is checked) and by
every switch gate. A manager is not told: what happens next is about money, the owner's.

## 3 · Top up, or pause

- **Automatic top-up allowed** (`premium.setAutoTopUp`, owner only, a monthly cap in credits): the switches keep running. There is
  no way to buy credits in the app yet (`premium/ui/BuyCredits` says Coming soon; no act sells credits), so a top-up cannot pay by
  itself. It is recorded as **requested** (`top_up_month`, `top_up_credits` = the cap), once a month, and put on the owner's to-do
  list (Home's "Needs you now" and My Work: "Top up 800 credits", to `/premium#top-up`); the notice says plainly that nothing was
  charged. The to-do goes when credits are back above 80% used (a bigger plan, an operator's grant) or the month turns.
- **Not allowed**: background AI work is paused until the 1st of next month or a top-up. Paused is never stored: it is read
  from the ledger each time (`creditStanding`), so a top-up or the next month's grant lifts it with nothing to undo. Paused
  kinds are the ones marked `pausable`: AI answers, repeating plans, the daily brief, act within my limits. Never paused: the
  website check and Rules (no credits), alerts (urgent, no credits), and anything the member asks for themselves (a Studio turn,
  a piece, an Ask: they are not switches).
- The switch says so: `<CreditsLine>` shows "Paused. 80% of this month's credits are used, so background AI work waits until
  1 January or a top-up. Anything you ask for yourself still runs." Plans shows the same under "When credits run low".

## 4 · Never mid-task, enforced on the server

`switchGate(companyId, kind)` is asked by the background handler **before** it starts a run, never during one. Today:
`seo.weekly` (`runWeekly`) asks it before `startRun`; a paused week is skipped, the member told why (`seo.weekly_skipped`),
nothing charged, and it tries again next week. A run already started (`seo.aiRun`, `runAnswersBatch`) is not gated: it
finishes and is charged as quoted, even if the month crosses 80% while it runs. The repeating-plan and brief handlers call the
same gate with their kind.

## Tests

`src/modules/projects/__tests__/switch-credits.test.tsx`: the catalogue's sums; the line shown before the first switch-on and
not after; the warning once (owners only, emailed) and nothing under 80%; the pause for pausable kinds only, lifted by credits
coming back; top-up allowed (keeps running, asked once, on the to-do; a manager cannot set it); allowed after the warning; the
weekly handler refusing to start a paused company's run; a run already going finishing and being charged.
