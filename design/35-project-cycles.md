# 35 · The project page, cycle by cycle

2026-11-28. Asked by Rohit, with a screenshot: "check the discrepancy here, find out why the Summary shows a different result; explore the
full project section in multiple cycles like you are doing with the Studio."

The page (`/projects/[code]`) shows the same project from several sides:
- the head (`ProjectHead`), "Run this project" (`RunProject`), the map (`MapSection`) and "Pantara AI results" (`AiResults`);
- the facts: `Summary`, `Companies`, `Sequence`, `Takers` and `Sells` (`ProjectFacts`);
- the Studio column (`StudioColumn`).

Each side reads one of two sources: the project's posted jobs (`projectView`), or its plans (`projectWorkspaces`: bricks not posted yet,
Pantara AI's pieces). A side that reads only one tells a different story from its neighbours.

## Cycles

- **Cycle 1, 2026-11-28: the Summary counts the whole project.**
  - Found: Summary read posted jobs only. A project whose work was all in its plan said "0 of 0 closed · Worth: Nothing yet" while Pantara
    AI's results beside it showed 2 pieces made and "3 bricks are ready for the market".
  - Now (`plan-figures.ts`, `Summary` `plan`):
    - "X of Y done" counts posted jobs plus the plan's bricks to post plus Pantara AI's pieces; done is closed jobs plus the pieces made.
    - A line under the counts: "Not posted yet: 3 jobs · Pantara AI made 2 of 2" (and how many are being made).
    - With nothing posted, the figure is the plan's, labelled "Planned": "what the jobs to post come to; nothing is posted yet".
    - With jobs posted, the worth stays theirs, with "and £X more planned, not posted".
  - Tested in `projects/__tests__/plan-figures.test.ts`, `summary-ui.test.tsx` (the screenshot's case) and
    `tests/journeys/project-column.spec.ts` (a template project's Summary).
- **Cycle 2, 2026-11-28: the Projects list and the head's ring count the whole work too.**
  - Found: the Projects list said "0 jobs · No jobs in it yet · None" for projects full of planned work (two coffee shops of 21 planned
    jobs; the SEO project with 2 of Pantara AI's pieces made). The head's ring said 0% beside 2 of 5 done.
  - Now: `planCountsOf` (project-queries) reads each of this company's plans: the bricks to post, Pantara AI's pieces made and being
    made, and what the bricks come to. It reads them as the board does, from the stored rows.
  - A card says "5 planned · Pantara AI made 2 of 2", "Planned, nothing posted yet.", the planned worth labelled "planned", and
    "X% · d of n done" over the whole work. "Nothing planned yet." only when it is true.
  - The head's ring uses the same count (`ProjectHead` `plan`), so the head, the Summary and the list agree.
  - Tested in `studio/__tests__/template-questions.test.ts` (a template project's counts; another company's plans never counted) and
    `tests/journeys/project-column.spec.ts` (the list card).
- **Cycle 3, 2026-11-28: Pantara AI's pieces in credits, and facts before a piece.**
  - Found on the SEO project: the map priced Pantara AI's two pieces "£300" and "£500 · Made by AI", though each was made for 10 credits.
    A piece Pantara AI makes is now priced in its credits on the map ("10 credits"; `map-of.ts`). A market brick keeps its money.
  - Found on the same project: Pantara AI made the keyword report and the page wording for a shop it knew nothing about ("I don't know
    your products or countries"). The Studio had offered the cards and asked for the shop's details in the same turn.
  - New rule `INPUTS_FIRST`: a piece that depends on facts only the member has, which the conversation, the brief and the documents do
    not give, is asked for first, with ask_member (choices, the usual one recommended). The card comes once they answer or skip.
  - Live: "Write SEO page titles and meta descriptions for my online shop" now asks what it sells, which pages and where it ships. A
    logo and a brand design still go straight to their cards.
  - Tested in `projects/__tests__/bricks-ui.test.tsx` and the live eval "facts first".
- **Block 6, 2026-11-28: Bricks you sell, inside your own project** (call 2026-11-26, 40:14: "I run a plumbing company… I sell plumbing
  bricks. You need to be able to overview all of that inside a project").
  - **Add a brick you sell** (`projects.addSold`, table `project_sold_jobs`): your project's company attaches jobs it holds, taken on the
    market in anyone's project. It replaces the "Coming soon" button. Only the project's company may add, and only jobs it holds.
    Nothing about the job changes.
  - **The overview** (`projects/sold-queries`):
    - each brick with its customer and where its money is: paid to you, held for you, customer to pay in, or no money yet;
    - the payments summed per currency;
    - your customers, with their jobs and totals.
  - **Take off** (`projects.removeSold`) removes a brick from the overview. In someone else's project the card still lists only your jobs
    there.
  - Tested in `projects/__tests__/sold.test.ts` and `bricks-ui.test.tsx`.
- **Deep check, 2026-11-28: the analytics and Insights project picker.**
  - It still said "No jobs yet · Not priced" for planned projects. It now counts the whole work, as the project page does: done of all,
    how many are not posted yet, and the planned worth.
  - `/studio/insights?project=P-…` refused the company's own project code; the code is accepted beside the id.
  - Tested in `studio/__tests__/picker-whole-work.test.tsx`.
- **Business checks, 2026-12-05** (client chat 2026-12-01 "in house bank solutions… one of the checks on the studio project", 2026-12-04
  "the checks of business like website, cybersecurity product etc are not there yet").
  - A "Business checks" section under Pantara AI results on the project page, the project's own company only (other readers get none:
    the checks read its bank account and its pieces). Read in `projects/checks-queries.ts`, derived from stored rows, nothing new stored.
  - Six checks, each Done, In progress or Open: Website (a done `site` piece, or a delivered job / brick whose title says website),
    Logo and brand (a done logo piece, or a brand job), Business bank account (a bank payout destination on Money, verified = done),
    Identity check (the company's entity check; a sole trader's person check), Cybersecurity (field SC or its words), Legal (field LE or
    terms / privacy). A running piece, a posted or held job, or a brick still on the map is In progress.
  - An open check offers "Make it with Pantara AI" (fills the chat beside the map) and "Post a brick" (adds the brick to the map through
    `studio.addBrick`); bank and identity link to Money and Settings. Tested in `projects/__tests__/business-checks.test.ts`.
  - A security or legal piece Pantara AI drafted is In progress, not Done (a review by people makes it done); the "Every business
    needs these" strip leaves out what the checks show (website, brand, legal, security) and keeps company set-up and payments.
