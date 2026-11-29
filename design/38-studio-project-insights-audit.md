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
