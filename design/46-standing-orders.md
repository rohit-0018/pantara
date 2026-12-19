# Standing orders, budget pots and approval limits: a design to agree

> **Answered 2026-12-14** (client checklist, Part 1 items 7-15): they are called **Rules**, not standing orders (in the UK a
> standing order is a bank payment). A Rule's three actions are Tell me, Suggest the work, Start the work (only within the limits);
> pots are money only, one per plan or area inside a project, no carry-over unless switched on, Pantara's fee counted at posting;
> the approval limit starts at £0 with a first-time offer; managers act within the owner's limits, every change in Activity with
> undo. This document is kept for its history; the build follows the client's answers.
>
> **Built 2026-12-14: budget pots** (items 9, 11-15, 45). `project_pots` (one per plan, or one for the rest of the project) and
> `company_limits` (how far managers may go). `projects/pots.ts` does the sums: a job counts from posting at its price plus Pantara's
> fee (committed), then the rail's own amount once held (held) and paid out (spent), with money paid in on top of the hold (`hold_extras`, held or released; QA 15 Dec Q15-5), and a split hold as spent at what left the buyer, net of what came back (QA 18 Dec E-MON2); left is the size, plus any carry-over, less all
> three. Each pot shows the credits its plans used in its period. The acts are `projects.setPot`, `removePot`, `undoPotChange`
> (owner only) and `setManagerLimit` (owner only); each change is a `pot.*` event on the project, read on Activity and beside the
> pots with Undo. A pot at 80% notifies the owners once a period (`projects/events.ts` `warnPots`, on `job.posted`,
> `studio.posted`, `pot.set` and `pot.undone`: a pot made smaller warns too, QA 15 Dec Q15-12). The project page's **Budget pots** row shows them and the project's total. `fitsPot` is the check Rules will use
> before starting work (item 10). Defaults taken: DEVIATIONS 2026-12-14.
>
> **Built 2026-12-14: Rules** (items 7, 8, 10, 12). `project_rules`: one line on one project's website, watched on the weekly checks that
> already run, `ai_mentions` (at least this % of AI answers name the business) or `site_problems` (at most this many failed website checks; a
> site that cannot be read crosses it). The seo jobs say what each finished check found (`seo.ai_checked`, `seo.site_checked`, with the
> host); `projects/events.ts` `checkRules` reads them against every Rule switched on, and acts once a crossing, re-armed when the line is
> kept again: **Tell me** notifies the owners and writes `rule.crossed` to Activity; **Suggest the work** also puts the Rule's work on the
> to-do list (`waiting`); **Start the work** queues `studio.ruleStart` and tells the owners once, after the limits decide, with the figure the crossing check found: "Pantara started … within your limits, as J-…", "Pantara asks first", or "Nothing was started: …" when the line was kept again first (QA 15 Dec Q15-11), which posts the work through `studio.postRuleWork` in the name of
> the member who set the Rule only if it passes the readiness check (title, brief, field, done criteria, fixed price, deadline), fits the
> project's own pot ("the rest of the project") under its per-item limit and in what is left (`fitsPot`), and stays within the plan's open
> jobs; otherwise the work waits on the owner with the reason, and they are told. The Studio posts it because it composes the Market. The
> acts are `projects.setRule`, `switchRule`, `removeRule`, `putOffRuleWork`, `undoRuleChange` (owner only); a manager sets Tell me
> and Suggest within the owner's managers' limit (the work's price plus fee), never Start (item 10: only the owner switches that on).
> Rules cost no credits of their own: each says the credits the weekly AI answers it reads take. Reviews wait on the Google profile
> connector. Defaults taken: DEVIATIONS 2026-12-14 (Rules).
>
> **Built 2026-12-16: "Make it a project"** (Checklist 31: "One click creates the project with its plans, suggested budget pots, suggested
> switches and the business memory. Nothing is posted or spent until the owner confirms."). The plan's button reads **Make it a project**
> (the plan page's rail, the Studio canvas, the plan map); it runs `projects.fromPlan` as before, and its `project.created` (with
> `studioPlanId`) has the Studio's listener (`studio/events.ts`, in the same transaction, so the chat's `projects_fromPlan` gets it too) add:
> a **suggested pot** for the plan (`project_pots.suggested`, 0154), sized to the plan's money jobs with Pantara's fee in its main currency,
> once (`studio/make-project.ts` `suggestedPot`), which counts for nothing until the owner keeps it: no 80% warning, not in the project's
> total, no limit a Rule reads; **Keep this pot** (`projects.keepPot`, a `pot.kept` event, listed beside the pots) or saving it changed
> keeps it; **suggested switches** (`project_switch_ideas`): a website in the plan suggests the weekly website check and a Rule on it, a
> business that sells or has a website the weekly AI answers, each with why (naming the job), shown as **Suggested switches** on the
> project, off until switched on where it lives (Monitoring, Rules), or put aside with **Not now** (`projects.dismissSwitchIdea`); and
> the **business memory**: the place and money the plan's own words give, and its budget as the money, only where the memory has nothing
> yet and only with the person's memory on, shown as **Business memory** on the project with the words each came from. Nothing is posted,
> held or spent, and no switch is turned on. Tests: `studio/__tests__/make-project.test.tsx`.

For Kirill and Jamie, from the engineering team. 12 December 2026. Nothing here is built yet. Please answer the six questions at the end
before we build it.

## What the call asked for

On 7 December you asked for business controls on a project:

- "Keep AI mentions above 60%"
- "Spend up to £300 a month"
- "Reply to every review within one day"
- "Surface reviews below three stars"

You also asked that owners set approval limits, and see what was done in the project and on Money.

## The three parts

**1. A standing order** is a rule on one project. It has three parts:

| Part | Example |
|---|---|
| What to watch | AI mentions, out of all answers asked |
| The line | Above 60% |
| What to do when it is crossed | Tell me, suggest the work, or start the work within the budget |

It is checked on the weekly checks that already run. Two things can be watched today:

- How often AI assistants mention the brand, from the weekly AI answers
- Whether the website's checks pass, from the weekly website check

Reviews can be watched only once Pantara can read them. That waits on the Google profile connector, which is not built yet.

**2. A budget pot** is the most a project may spend in a month, for example £300 and 500 credits. It counts:

- The jobs posted from the project, at their price, when they are posted
- The credits Pantara AI spends for the project

The project page and Money each show what was set, what is spent and what is left. A pot is a limit, not money set aside: Pantara still
never holds money, and each job is paid in as it is today. When a pot runs out, its standing orders pause and the owner is told.

**3. An approval limit** says how much may be spent without asking, for example "jobs up to £100, Pantara AI up to 50 credits". Anything
above it waits for an owner's or manager's yes, on the project page and on Money. Today every spend already waits for a yes, so a limit
of zero keeps things as they are.

Every action a standing order takes appears in the project's Activity, named with its rule, such as "by standing order: Keep AI mentions
above 60%". Only owners and managers set rules, pots and limits. Everyone else on the account can see them.

## How the examples fit

| Example | Can we build it now? |
|---|---|
| Keep AI mentions above 60% | Yes |
| Spend up to £300 a month | Yes, as a budget pot |
| Reply to every review within one day | After the Google profile connector |
| Surface reviews below three stars | After the Google profile connector |

## What we would build, in order

1. Budget pots and approval limits on a project, counting the jobs it posts and the credits it spends.
2. Standing orders on the two things that can be watched today. Each one tells the owner and suggests the work, or starts it within the
   pot and the approval limit.
3. Review rules, once the Google profile connector is built.

## Six questions

| # | Question | What we suggest |
|---|---|---|
| 1 | Does a pot hold money, credits, or both? | Both, as two separate amounts, because they are paid differently |
| 2 | May a standing order post a job on the Market without asking, when it is under the approval limit? | Yes, but only if the owner switches that on for the rule. It is off by default |
| 3 | What is the approval limit before an owner sets one? | Zero, so everything asks first, as today |
| 4 | Does money left in a pot carry over to the next month? | No. Each month starts at the amount set |
| 5 | Does a pot belong to one project, or can one pot cover several? | One project. A company-wide pot can come later |
| 6 | Who may change a rule, a pot or a limit? | Owners and managers, until Jamie's project roles say otherwise |
