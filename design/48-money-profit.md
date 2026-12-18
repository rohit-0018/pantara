# 48 · Money & profit

Checklist 42 ("Money & profit") and Part 5 item 66 ("Estimates until real accounts are connected"). One section on a project that says
what it costs to start, what is raised against it, sales, costs and profit each month (the plan beside what happened), when the business
pays for itself, weeks of cash left, profit per item after fees, and what each plan spent and brought in. Every number says where it came
from.

## Where each number comes from

| Source | Said as | What it covers |
|---|---|---|
| `accounts` | "From your bank or accounts (Xero or QuickBooks)" | Actual sales and actual profit. **No accounts source is connected yet**, so these are never a number: the page says "Connect Xero or QuickBooks for actual sales". Nothing is invented in their place. |
| `estimate` | "Estimate" | Everything worked out from the owner's estimates form, or from the plan's start-up figures (studio economics) where the form is blank: the plan columns of each month, the cost to start, payback, weeks of cash left, profit per item. |
| `records` | "From Pantara's records" | Money that really moved on the rail: holds released on the project's jobs (the price plus Pantara's fee, with any payment on top), the project's jobs with Pantara's fee in the cost to start, and capital raises. |

## One function

`src/modules/projects/money-profit.ts` `moneyProfit(input)` is pure and the only place these numbers are worked out. Its read is
`moneyProfitOf(viewer, projectId, given?)` in `money-profit-queries.ts` (the project's own company only, in the `WHERE` of every read).
`given` lets the project page hand in `planFigures(...).money` and `.weeks`, the same one total every other project section reads, so the
cost to start is never counted a second way. The section renders as `MoneyProfit` (`ui/MoneyProfit.tsx`).

The formulas live as pure, tested functions in `src/core/cashflow.ts` (new) beside `src/core/breakeven.ts` and `studio/startup.ts`
(existing, reused).

## The estimates form (item 66)

Stored in `project_estimates` (migration 0158), one row per project. Each figure is nullable: a blank is "not given", never 0.

| Field | Column | Read from the plan when blank |
|---|---|---|
| What is sold | `item` | economics `item` |
| Price of one item | `price_minor` | `price` |
| Cost to make one item | `unit_cost_minor` | `unitCost` |
| Fixed costs a month | `fixed_monthly_minor` | `rent + otherMonthly` |
| Items sold a month | `sales_per_month` | `settledSales` (with its `firstSales` and `rampMonths` ramp) |
| Cash in the bank now | `cash_minor` | none |
| Card or payment fee, % of the price | `fee_bp` (basis points) | none |

The plan's figures are read only when the plan is in the form's currency. The deposit and first stock still come from the plan.

## The formulas

All money in minor units, exact (`bigint`); items sold a month kept to three decimals.

- **Payment fee on one item** = round-half-even(price × fee_bp ÷ 10,000) (`feeFor`, the same rounding as every other fee).
- **Profit per item after fees** = price − cost per item − payment fee. Its percent = profit ÷ price. (`perItem`)
- **A month's plan** (`monthOf`), with *units* the items sold that month:
  - sales = price × units
  - costs = (cost per item + payment fee) × units + fixed costs a month
  - profit = sales − costs
- **Items sold in month m** (`salesIn`, studio/startup): from the plan's first month's sales to its settled sales evenly over its ramp
  months; the form's own figure is flat from month 1. Month 1 is the month the business opens: the project's start plus the plan's weeks of
  work. A month before opening sells nothing and has no running costs in the plan; what is spent then is the cost to start.
- **Weeks of cash left** (`weeksOfCash`) = cash ÷ weekly net burn, rounded down, where
  weekly net burn = (monthly costs − monthly sales) × 12 ÷ 52, rounded up (never more weeks than there are). The month is the plan for the
  current month (month 1 if not open yet). No burn (sales cover costs) is said as "not running down", not as a number of weeks.
- **Break-even and when it pays for itself** (`startUp`, studio/startup): the cost to start = the jobs with Pantara's fee + deposit +
  first stock + the cash to cover the months that lose money; it pays for itself in the first month the running total of monthly profit
  earns that back. The estimates are handed in with the payment fee added to the cost per item, so payback is after fees too. The date is
  the project's start plus its weeks of work plus that many months. `breakEven` (core/breakeven.ts) stays the Studio's flat version:
  margin = price − cost per item; sales to break even = ⌈one-off cost ÷ margin⌉.
- **Raised against needed**: needed = the cost to start; raised = the price of the project's capital bricks (field `CP`) that closed
  (confirmed or paid); the target is all its live capital bricks. No capital brick: "Not raising".
- **Each plan**: spent = released holds, and split holds net of what came back (QA 18 Dec E-MON2), on the jobs posted from that plan's rows (records); brought in = the count and unit the owner
  records (`projects.setPlanResult`, table `plan_results`); cost per result = spent ÷ count, rounded half up. Said as
  "Marketing: £300 → 40 bookings, £7.50 each".
- **Each month, actual**: costs = holds released that month on the project's jobs; sales and profit: accounts only (none yet).

## Acts

- `projects.setEstimates` (tier `commit`): upserts the form; event `estimates.set` on the project.
- `projects.setPlanResult` (tier `commit`): upserts a plan's result; the plan must be in the project; event `plan_result.set`.

Both: an owner or a manager of the project's company (`may(actor, "job.poster", …)`), the project row locked first.

## Left for later

- Actual sales and profit wait on a Xero or QuickBooks connector (the client applies for the keys, OPEN-ASKS).
- Credits a plan used (item 45.5) are shown on its pot, not added to its spend here.
