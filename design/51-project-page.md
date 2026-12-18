# 51 · The project page as a business

Checklist Part 3, items 36-53: the project page reads as one business. This doc says what each section is, where it reads from and which
act writes it. Money & profit (item 42) is `48-money-profit.md`, briefs and alerts (38-39) `50-briefs-alerts.md`, switches and credits
(43-44) `49-switch-credits.md`.

## Order on the page

`src/app/(member)/projects/[code]/page.tsx`, top to bottom:

1. **Briefs and alerts** (`Briefs`, owner only).
2. **To do** (`#todo`, `TodoList`, owner only). Everything waiting on the owner, oldest deadline first.
3. **Plans map** (`PlansMap`). One card per plan (goal), plus the business-basics card.
4. **Money & profit** (`MoneyProfit`, owner only).
5. Folds below: Ideas, Who's on it, Switches, Monitoring, Rules, Pots, Business memory (with the venture brief inside), Business checks
   (`#basics`), Pantara AI results, From a template, Activity, project facts.

Running a plan (Run, Made here, the brick map) moved to the plan's own page, `/projects/:code/plans/:id`, so the project page stays one
screen of decisions.

## To do (item 37)

`todoOf(project, actor, ws)` in `src/modules/projects/todo-queries.ts`. Kinds, each with its link and deadline:

| Kind | From | Deadline |
|---|---|---|
| decide | companies asking to take a job (`counter_offers`) | none |
| sign_off | delivered work waiting on the owner | delivered_at + 3 days (after that it is approved by itself) |
| yours | "You" jobs on the plan | the row's due date |
| rule | a Rule that held a move back (`project_rules.waiting`) | none |
| idea | an idea a manager could not do inside the limits (`project_ideas.state = waiting`) | none |
| failed | a Pantara AI piece that failed | none |
| price | a job whose price is out of the market's range | none |

## Plans map and plan pages (items 36, 40, 41)

Migration 0160 gives `studio_plans` a `title`, `success_measure`, `cadence` (once, weekly, monthly), `period_start` and `due_on`, and adds
`studio_plan_waits (plan_id, waits_on)` for the arrows between plans. Every project has at least one plan (the migration adds an empty one
where none existed).

`planCard(...)` in `src/modules/projects/plans-map.ts` is the only place a card's status is worked out:

- **Stuck**: a dispute, a failed piece, or it waits on a plan that is not finished.
- **At risk**: a job is late, the pot is overspent or 80% used, or it is due within 7 days and less than 70% done.
- **On track**: otherwise.

Each card shows how much is done, its pot, the next step and who is on it. Acts: `projects.setPlan` (title, measure, cadence, due date,
waits on; refuses a circle of waits with code `loop`) and `projects.newPlan`. The plan page (`PlanHead`, `PlanTimeline`) shows the measure,
the pot, a timeline of what holds it up, and each brick with who does it, the price and its state.

## Ideas (items 44-47)

`project_ideas` (0160). The background job `projects.readIdeas` (daily, 06:30) reads the company's newest finished website check and turns
its findings and proposed jobs into ideas through `ideasFromScan` (`src/modules/projects/ideas.ts`). A check the site blocked (no status, or
4xx/5xx) makes no ideas, so a blocked check never sells a fix. Each idea says what was noticed, the evidence and its date, how sure Pantara
is, the move, its cost (money, or credits for Pantara AI), the expected result, the pot that pays and who should do it and why.

`studio.doIdea` adds the idea's row to a plan (or a new plan). Inside the limits (Pantara AI work, or the plan's pot has room, in the idea's currency) it is done
at once; a manager past the limit leaves it `waiting`, on the owner's to-do list, whatever they send: only the owner takes it past. People work is added as a row; posting it still goes
through the owner's confirm. `studio.dismissIdea` is "Not now".

## Who's on it (item 39)

`whoOf(project, actor)` in `who-queries.ts`: the owner (as CEO), Pantara AI, the team, companies working now and companies invited.

## Business memory (item 47)

`business_notes` (0160): facts, preferences, rules and brand lines about the business, each with where it came from (conversation, owner,
plan, venture brief). After every Studio turn `notesOf(message)` keeps the lines the owner said (`agent.keepNotes`, tier never), and they
reach the next turn's system prompt (`notesLine`). The owner corrects or deletes any line (`agent.correctNote`, `deleteNote`,
`correctFact`, `deleteFact`) in the Business memory fold.

## Repeating plans (item 53)

`projects.repeatPlans` (daily, 00:20): when a weekly or monthly plan's period has passed, every finished job of the last period is added
again as a fresh row for the new one, unposted, at the same price and checks. Unfinished work carries on. Idempotent per plan and period.
A repeating plan stops while the company's credits are paused (`switchGate`, 49).

## Receipts and bricks you sell (items 48-52)

`/jobs/:code/receipt` (`receiptOf` in `src/modules/jobs/receipt-queries.ts`): what was asked, who did it, who checked it and which checks
passed, what was paid and when, and the result measured after (the website score before and after, from `visibility_scans`). The company's
record page shows the bricks it sells (`SoldHere`, `soldByCompany`) to its own members.

## Tests

`src/modules/projects/__tests__/project-page.test.ts` (plan card status, ideas from a scan, repeat rows, notes, setPlan/newPlan and the loop
refusal, doIdea inside and past the limit, dismiss, note correct and delete), `briefs-alerts.test.ts`, `briefs-ui.test.tsx`,
`switch-credits.test.tsx`.
