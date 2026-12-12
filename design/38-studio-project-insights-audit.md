# 38 · Studio, projects and Insights: accuracy audit (2026-11-29)

A read-only audit traced every figure from query to screen and every flow to its end. Owner: "it should be accurate and useful; research
and find flaws". The 28 findings are verified at the cited code; status is updated as each is fixed.

| # | Area | Finding | Status |
|---|---|---|---|
| 1 | Analytics | Spend, Progress, Timeline, Price and the head line count posted jobs only: a planned project reads "No jobs yet" | ✅ fixed: Spend, Progress, Timeline and the head count the plan's bricks not posted |
| 2 | Insights | Prices use the estimate stored at the cut (no viewer, so no fresh price) | ✅ fixed: Insights reads the plan with the viewer (today's prices) |
| 3 | Studio | A failed piece (outside a project run) or a failed change tells nobody; the card says "Started" | ✅ fixed: a failed piece or change is told (notice) and said in its conversation |
| 4 | Insights | "Posting now" sums the price and fee of rows Pantara AI makes (paid in credits) | ✅ fixed: Posting now leaves out Pantara AI's rows |
| 5 | Project | The Projects list, the picker and the project page count plan work three ways (ai mode, newer run, plan_ids, site preview) | ✅ fixed: the list counts Pantara AI rows as the board does (ai mode, preview, a newer run in hand) |
| 6 | Project | Done % counts ended jobs in the total (head 50% vs Analytics 67%) | ✅ fixed: ended jobs are out of every done % |
| 7 | Project | A delivered job past its deadline is "late" in the head, not in Analytics | ✅ fixed: a delivered job waits on a tick, not late, everywhere |
| 8 | Insights | One job is compared with two different typical prices, and the % is cut, not rounded | ✅ fixed: the % is rounded; Insights compares the rows still to post, Analytics the posted jobs, so no job is compared two ways |
| 9 | Insights | "Pantara AI time · N jobs made faster" counts rows only eligible | ✅ fixed: posted rows left out; said "could make faster" |
| 10 | Insights | The AI answers block is company-wide, not the project's | ✅ fixed: titled "Your company in AI answers" |
| 11 | Project | "£X up front" includes withdrawn, expired and closed jobs | ✅ fixed: ended jobs pay nothing up front |
| 12 | Analytics | "N need a supplier" includes bricks already posted | ✅ fixed: only unposted bricks need a supplier |
| 13 | Analytics | The Legal card misses legal bricks Pantara AI drafts | ✅ fixed: Pantara AI's legal drafts count as legal work |
| 14 | Project | "Sells" counts refunded and unfunded jobs as money still to pay in | ✅ fixed: refunds left out; never funded said apart |
| 15 | Project | A job waiting on a withdrawn step reads "Waiting" with no way out said | ✅ fixed: says the step it waits on was withdrawn, and the way out |
| 16 | Project | The project head has Analytics but no Insights button | ✅ fixed: Insights beside Analytics on the head |
| 17 | Project | "N offers of other terms" counts refused, withdrawn and superseded offers | ✅ fixed: open offers only |
| 18 | Insights | "Saved" counts the poster's own people | ✅ fixed: saves by other companies only |
| 19 | Project / Studio | The project and plan pages do far more database work than needed | ✅ fixed: plans read in parallel, each plan's reads side by side |
| 20 | Insights | Insights reads every plan twice and builds the whole projects board for its picker | ✅ fixed: Insights reuses the plan it read |
| 21 | Studio | The Studio re-renders every 5 s while another conversation runs, tab hidden or not | ✅ fixed: no refresh while the tab is hidden |
| 22 | Studio | The plan page's Map total includes Pantara AI and capital rows | ✅ fixed: the Map total is the plan's cost |
| 23 | Studio | A failed server call on a proposal card crashes the page | ✅ fixed: a failed call says so on the card |
| 24 | Analytics | `/studio/analytics?project=P-…` refuses the project's code | ✅ fixed: Analytics takes the project's code |
| 25 | Analytics | "Nobody on Pantara has delivered X" claims too much | ✅ fixed: "Nobody listed" |
| 26 | All | A project with more than 12 plans loses its newest; "Open the plan" opens the oldest | ✅ fixed: the newest 12 plans, oldest first |
| 27 | Insights | "Around the project · N open now" counts Wire posts; demo rows crowd real ones out | ✅ fixed: a wider read before demo and own rows are left out; "jobs and posts" |
| 28 | Studio | After a "price is stale" refusal the old quote and its button stay | ✅ fixed: a stale quote is cleared |

## Insights page, second pass (2026-11-29, user report)

The project card in the Insights picker said "5 jobs · 0 done · £3k planned"; the page it opened led with "Interest: 0 jobs posted" and
"Who you know: 0", folded what it did know (what posting costs, two jobs Pantara AI could make) and showed £3.4k (the fee folded in), and
under a crypto project it showed a coffee brand's AI answers. Nothing was approved by the client beyond "build the Insights page for a project"
(Kirill, call 2026-11-26, 16:21) and, for what it shows, "approximate headline … the price of bricks, someone launched something or someone's
looking for something … someone that you know … then … in more detail with data and statistics" (call 2026-11-07, 16:18).

- One count for the card and the page: `studio/ui/analytics/figures.ts` `pickFigures` (jobs, done, held up, not posted yet, planned or cost);
  the Picker and the page's top both read it, so they cannot disagree. The "N jobs posted" under the name (`projectInsightsOf` `posted`)
  leaves withdrawn, expired and handed-back jobs out, as the card and the project page do (QA 2026-12-12 #47); whether anything was
  ever posted (`ever`, every state) decides the Interest section, the project page's "On the market" tile and the projects list's pulse,
  so the views of jobs since withdrawn still show.
- The page opens on those figures, then "What matters now": at most four headlines from the same rows as the sections (`shape.ts`
  `headlines`: what Pantara AI could make, what posting the rest costs with the fee said apart, who you know, prices against settled work,
  offers and views, jobs like these open on the Market).
- Every section with rows starts open; the empty ones are one line each under "Nothing to read yet" with their way on (`InsightsView`).
- "Posting now" shows the work's price with the fee beside it ("£3k · for the work + £360 fee"), as the card says it.
- AI answers show only for a brand that is this project's (its venture brief's brand name or its title); otherwise one link to AI answers.
- Tests: `studio/__tests__/insights-top.test.tsx`, `pieces-ui.test.tsx` (updated).

## Findings (2026-12-11, client call 2026-12-07: "financial checks, and every finding in one place")

Two sections open the Insights page, before Interest. Pure rules in `studio/findings.ts`, rows in `studio/findings-queries.ts`
(`projectFindings`, the project's own company only).

- **Money checks** (`moneyChecks`): jobs not paid in, delivered and waiting on a tick, in dispute, paid in and held; the budget, over or
  within, or "Budget in another currency" when the budget was said in a currency the work is not priced in (a ₹8 lakh budget is kept as
  INR, never read as £800,000, and never compared; "$40k" to a USDC company is its own currency: QA 2026-12-12 #49); jobs without a price; jobs above the typical price (settled work only, nothing said where there is too little of it); one company
  holding 60% or more of at least three taken jobs. Amounts in different currencies are listed, never added together.
- **Findings** (`findingsOf`): those that need something, with jobs past their deadline, pieces Pantara AI could not finish, brief changes
  waiting for a yes, open business checks and what the last website check failed. What to fix comes first (red), then what to look at (gold);
  what is fine stays in Money checks (green). Each opens the place it is put right.
- Counted as they read (tester 2026-12-12 #5): Findings says "4 to fix, 2 to watch" (or "2 to watch"), Money checks "1 fine, 1 to fix",
  never "of N" with the gold rows unsaid. The brief and business-check links open their row on the project page (`Fold` `hash`) and
  bring it into view; a check with no page of its own opens `#business-checks`. Prices (and "above the suggested price") leave out
  rows Pantara AI makes for credits, as Posting now does.
- Nothing here is scored or generated: each line is a stored row, and no model is called.
- `readingsFor` failed the whole page for a plan whose rows were all taken out (an empty `in ()`); it now reads as nothing to show.
- Tests: `studio/__tests__/findings.test.tsx`.
