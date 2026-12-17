# 47 · Briefs and alerts

Checklist items 38 (briefs and alerts at the top of the project), 39 (in the app, by email, and by Telegram once connected) and 61
(Pantara AI writes the briefs and sends the alerts; every line links to where it came from). Migration `0157_briefs_alerts`.

## What the owner sees

`src/modules/projects/ui/Briefs.tsx` (`<Briefs read={await briefsOf(viewer, projectId)} tz={...} />`), meant for the top of the
project page, anchor `#briefs`:

- the latest **weekly brief**, by section (Results, Money, Next week), every line a link;
- the **daily brief** and its switch;
- the **alerts**, each a switch, with what the two without a data source wait on;
- the last five alerts raised, each a link.

The owner sets the switches (`project.alerts` in `core/authz.ts`); anyone else on the company reads them with a `<WhyNot>`. A reader
from another company gets `null` (the project's company is in the `WHERE`).

## The briefs

| Brief | Default | When | Lines |
|---|---|---|---|
| Weekly | on | Monday 07:00 London (`projects.weeklyBriefs`) | **Results**: jobs confirmed in the week (`/jobs/<code>`), pieces Pantara AI finished for the project's plans (`/studio/<plan>/ai/<work>`), website checks of the project's site (`/seo/check/<id>`), each active Rule's last reading (`#rules`). **Money**: each kept pot, spent, held and left of its size (`#pots`, the same `potsFor` the pots fold reads). **Next week**: late jobs, jobs due in the next seven days, delivered jobs waiting on the owner's confirmation, Rule work waiting on the owner. |
| Daily | off | 07:30 London (`projects.dailyBriefs`) | **What changed** in the last day: jobs taken, delivered, confirmed; pieces made; checks. **Urgent**: late jobs and the alerts raised in the day. |

Lines are stored as `{ section, text, href }` in `project_briefs.lines`, once per project, kind and period (`2026-W51`,
`2026-12-17`; unique), and sent once (`sent_at`), so a retried job never writes or sends a brief twice. A brief with no lines is kept
(the period is done) and not sent. Nothing is generated: every line is a row that exists.

The schedule fans out one `projects.brief` job per project, so each project is written, sent and retried by the queue on its own
(five attempts). Demo projects get none. Briefs go to owners and managers (they both run the project day to day).

## The alerts

One path, `raiseAlert` in `projects/events.ts`: the switch is read (the owner's row, else the kind's default), the alert is written
once per `(project, kind, key)` in `project_alerts`, and the owner is told.

| Kind | Default | Source | Key |
|---|---|---|---|
| A job running late | on | `projects.alerts` every 30 minutes: a job held (`accepted`), its deadline passed, nothing delivered | job and deadline |
| A pot at 80% | on | the pot warning that already ran on posting and on a pot change (`warnPots`), folded in | pot and period |
| The website down | on | `seo.site_checked` with no reading (the site could not be read), for each project whose website or Rule is that host | host and day |
| A Rule crossed | on | `checkRules` (Rules, design/46), folded in: Tell me and Suggest the work raise it; Start tells from the Studio once the limits decide | Rule and crossing |
| Cash below a line | off | **waiting**: Pantara keeps no bank balance; the owner sets the line, and the switch says "Needs Xero or QuickBooks connected". `cashCrossed` evaluates it once a cash figure exists. A budget said in conversation (`business_memory` money) is what the owner means to spend, not cash in the bank, so it is not used. | |
| A one-star review | off | **waiting**: no reviews connection yet; the switch says "Needs Google reviews connected" | |

## Delivery (item 39)

- **In the app** and **by email**: `notifyCompany` (category Projects), so the person's mail setting for Projects holds. A brief's mail
  is the `project-brief` template (`projects/mail.ts`): each section and line as a link.
- **Telegram**: for each person in the roles told who linked Telegram (`telegram_links.tg_user_id`), a `projects.telegram` job sends the
  text through the existing bot (`core/ports/telegram.ts`, `tell`), with every path made a full link. Nothing while Telegram is not set
  up on the host; a refusal (the person blocked the bot) is not retried, a fault is. No new dependency.

## Acts

`projects.setBriefs` (`weekly?`, `daily?`) and `projects.setAlert` (`kind`, `on`, `thresholdMinor?`, `currency?` for cash). Owner
only; each is an event on the project (`project.briefs_set`, `project.alert_set`) read on its Activity. Tier `commit` in the Studio.

## Tests

`projects/__tests__/briefs-alerts.test.ts` (real Postgres) and `briefs-ui.test.tsx`; the existing Rules and pots tests hold the folded
alerts to their old behaviour.
