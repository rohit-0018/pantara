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
    - The figure is labelled "Total" (Checklist 28, in place of "Planned" or "Worth" with "and £X more planned, not posted"): the
      plan's one total (design/08 "One total"), posted jobs at their price now and the rest to post, Pantara's fee on each, with a line
      under it "£X work + £Y Pantara's fee". Before it, the project said the posted jobs' worth and the plan's rest apart, so it never
      matched the plan page.
    - The owner's own jobs ("Yours", design/19) count in no planned worth; rows locked past the plan's limit do, as the plan card's
      total (`planCost`) counts them (QA 2026-12-14 A). On the map they read "Yours" then "Done" with no price, and "Locked" with
      See plans (`map.ts` `hold`).
    - A Yours job is part of the project: undone it is still to do (`toPost`), marked done it counts in done (`yoursDone`), on the page and
      the Projects list alike; locked and Yours rows are never ready or unpriced in either (`planCountsOf` reads `locksOf` and `runPlan`).
    - A row that waits on a Yours job may post once that job is marked done (`doneSeqsOf`); the lists ask no price of Yours or locked
      rows, show them no Pantara AI switch, and the Summary says the undone ones as "Yours to do", not "Not posted yet".
      In Run, a priced row that waits on an undone Yours job is in no lane to post: it shows under "Waits on your own job"
      (`runPlan` `afterYours`), and keeps the run card on the page.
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
  - A "Business checks" section under Pantara AI results on the project page, closed as one line (done of total, a bar, Show) until
    opened (client call 2026-12-07, 37:08), the project's own company only (other readers get none:
    the checks read its bank account and its pieces). Read in `projects/checks-queries.ts`, derived from stored rows, nothing new stored.
  - Six checks, each Done, In progress or Open: Website (a done `site` piece, or a delivered job / brick whose title says website),
    Logo and brand (a done logo piece, or a brand job), Business bank account (a bank payout destination on Money, verified = done),
    Identity check (the company's entity check; a sole trader's person check), Cybersecurity (field SC or its words), Legal (field LE or
    terms / privacy). A running piece, a posted or held job, or a brick still on the map is In progress.
  - An open check offers "Make it with Pantara AI" (fills the chat beside the map) and "Post a brick" (adds the brick to the map through
    `studio.addBrick`); bank and identity link to Money and Settings. Tested in `projects/__tests__/business-checks.test.ts`.
  - A security or legal piece Pantara AI drafted is In progress, not Done (a review by people makes it done); the "Every business
    needs these" strip leaves out what the checks show (website, brand, legal, security) and keeps company set-up and payments.
- **Open and edit a brick, 2026-12-08** (client call 2026-12-07, 01:06:12, Jamie: "the tick should select it, pressing the thing should
  open the brick… there's not even an edit button").
  - In Run this project, a brick's box ticks it and its name opens it on the map (`OPEN_BRICK` in `ui/map-model.ts`; the map view comes
    up from the list, the brick's details open and the map scrolls into view).
  - "Edit brick" is a button in the brick's details: title, price and scope through `studio.editRows`, as "Change before posting" was.
    A Pantara AI brick not made yet has it too, without a price. Tested in `projects/__tests__/brick-open-edit.test.tsx`.
- **Move bricks between Pantara AI and the Market, 2026-12-08** (client call 2026-12-07, 10:56 and 01:05:50, Jamie: "add an edit button…
  then just drag and drop… move to Marketplace… move to AI").
  - Run this project has Edit. While editing, a brick is dragged to the other lane or moved with its "Move to …" button (phones and
    keyboards); each move is `studio.setBy`, shown at once and undone with the act's sentence if refused. Every brick shows while editing.
  - A Market brick moves to Pantara AI only where it can make the whole piece (`ai.can`, mode `full`, not posted) and carries a
    "Pantara AI can do this" tag; the others say "Stays on the Market". A one-line hint stands in for the first-time tutorial Jamie
    suggested. Tested in `projects/__tests__/run-move.test.tsx`.
- **The project's Studio knows the project, 2026-12-08** (Kirill, Telegram 2026-12-07: it offered to make a website it had made; call
  2026-12-07 40:05: what was settled in the Studio was lost in the project).
  - Every turn of the project's conversation carries its state card (design/31 G13): plans with their answers and assumptions, each brick
    and what Pantara AI made of it, the checks and the documents. A piece run from the map is said in the project's conversation.
  - A website's later passes (polish, photo slots, photographs, self-check) share 12 minutes from the piece's start and each is skipped
    once it is spent; a pass that fails keeps the page before it. The log names the stage a failed piece stopped at.
  - What was asked and settled in the project's other conversations, the planning one included, is read with every turn of its column
    (design/31 G14). An empty column opens with "Ask about this project, or ask for more work in it.", up to three asks and Add a job; a
    project made from a template opens on its seeded first turn instead. A failed piece in the chat or its panel offers Make it again (the
    row's priced re-run) or, for a change, Try this change again.
- **The project page, redesigned in one pass, 2026-12-09** (approved mock-ups; plan in the UX review M1–M6). Every section, top to bottom:
  - **Head and Now strip** (`ProjectHead`, `NowStrip`): the ring and four buttons, Making · Made · Waiting on you · On the Market. A button shows
    only those bricks on the map (`#bricks[data-focus]`, each brick carries `data-brick`) and scrolls to them; pressed again it shows all.
  - **One count source** (`plan-figures.ts` `nowOf`): the ring, the strip, Run, the Bricks line, the Summary and the list read it, so no
    section counts the work its own way. Waiting on you = the owner's to-do list (Checklist 46): posted jobs handed in for them to confirm
    + their own "You" jobs not done + pieces that stopped + market bricks with no price + companies asking. Home's Needs you now lists the
    same items: the confirm moves from the work list, and the open "You" jobs from studio `ownerToDos` (a plan in a project by its
    project_id or the project conversation that cut it, as the page reads it), each to the project's Run, where Mark done is. A "You" job
    is never counted to post; done, it counts in Made and in the whole work. Made =
    Pantara AI's pieces made + the owner's jobs done + posted jobs closed (confirmed or paid; their bricks carry `data-brick="made"`). On the Market = posted jobs
    open, in hand, delivered or disputed; with none, its line says "N ready to post" (priced, waiting on no unmade piece: Run's "go to the
    Market", never an unpriced brick), else what was posted ("1 done · 2 withdrawn"), else "None posted". The whole work (ring, Bricks
    line, list card's "N planned") = posted jobs not withdrawn + unposted market bricks + raise (capital) bricks + Pantara AI's pieces, so a
    raise drawn on the map is counted (QA 2026-12-10 #3). Business
    checks keep their own six checks (a different thing) and say "the X check is in progress" in the strip's words.
  - **Made for this project** (`MadeHere`), right under the head: made pieces with their field's own mark and Open (the piece opens in
    place, in the results list), and the ones on the way: making, stopped with Try again, next. A failure is said once, here; Pantara AI
    results and Run only say "Stopped".
  - **Run this project** (`RunProject`): after posting it stays, one lane per side with a state word per brick (`brickState`, the strip's words).
  - **The confirm-before-post sheet** (`PostSheet`): "Review and run" opens a side sheet (bottom sheet under 768px; native `<dialog>`: focus
    trapped, Esc closes). One folding row per Market brick: what they hand over, Done means (each check editable, add or remove), due date,
    price, one "If you dispute" line. A brick with no price is dashed and left out; Pantara AI is one line with its credits. One button:
    "Post N jobs · £X and start M with Pantara AI (C credits)". Nothing posts without it: the old inline check, "Post them" under the results and
    the run bar all lead here. Its one press is `runWithEditsAction`: the changed lines are saved as the plan's own `studio.editRows`, then
    the run and the post go as confirmed; a refused edit stops everything and the sheet stays open with the reason. Every market line the sheet shows is saved as confirmed, a row held for a Pantara AI piece too (it posts later at
    what was confirmed); a row with no due date of its own saves the date the sheet showed, so the posted job carries it (review 2026-12-10).
  - **Held rows post from the server** (client checklist 2026-12-14): the press hands the rows held for a Pantara AI piece to
    `studio.postAfterAi`, which queues `studio.postHeld` with the hold and routes confirmed. The job looks every minute (`studio/held.ts`
    `heldNow`, the map's `runPlan` walk on the server) and posts each row through `studio.postPlan` as the member who pressed
    (`core/session.ts` `actorForSeat`: their seat on the company, never a session; nothing is posted once they leave it) as soon as no piece
    before it is still being made. The page need not stay open. A row whose pieces failed or were never started, a post refused, or a wait
    past 24 hours ends in one notice (`studio.held_not_posted`) linking the project's map; the cursor keeps only the rows still waiting, so
    nobody is told twice.
  - **A stored due date** is `due` (YYYY-MM-DD) on the plan row, in the row JSON (no migration): editable through `editRows`, and
    `studio.postPlan` posts the job with `row.due ?? post deadline`. A date in the past is refused as a job's deadline is, and nothing posts.
  - **Lower sections** fold to one row each with one line and one action (`Fold`): Business checks, Venture brief, Summary (with the
    timeline), Companies (with who has the bricks), Bricks you sell.
  - **Phone**: head, strip, Made, Run, Bricks, the folded rows; the Studio column is last and the "Ask the Studio about this project" bar
    (`AskBar`) leads to it. The map: a making brick has a slow persimmon sweep down its left edge, a made one the green ring, the legend says
    the strip's words; reduced motion keeps both still.
  - Tested in `projects/__tests__/now-strip.test.tsx`, `post-sheet.test.tsx` and `sheet-posts.test.ts`.

- **Activity, 2026-12-10** (client call 2026-12-07: action records, reviewed in the project). A fold on the project page lists what was done
  on the project, its plans and its jobs, newest first, twenty at a time (`?log=` cursor). Read from `events` and Pantara AI's finished
  pieces (`projects/activity-queries.ts`); nothing new is stored. Only events named in `projects/activity.ts` show, so bookkeeping stays
  out. The project's own company only: its people by name, another company as the company, the rest as Pantara or Pantara AI. Test:
  `projects/__tests__/activity.test.ts`.
- **When money is held, 2026-12-11** (design/44 B03). The confirm sheet asks "When your money is held" for the jobs it posts; the choice is kept
  for those the run posts later. Test: `projects/__tests__/post-sheet.test.tsx`.
- **Who gets each job, 2026-12-11** (client call 2026-12-07, brick routes; the part that needs no rule from Jamie). Every job in the confirm
  sheet has "Who gets it": anyone on the Market (the default), one company by its handle, or one of the poster's societies. One company is
  a direct offer as the job form makes it (`jobs/acts/post.ts` `offeredTo`, `writeOffer`), never on the market; a society's job is seen in
  that room only. `studio.postPlan` takes the routes as `__to`, set by the sheet alone; a handle nobody has is refused before an edit is
  saved or a credit spent, and a route that cannot be used posts nothing. Once any job goes elsewhere, each folded row going to the
  Market says "Anyone on the Market" (QA 2026-12-14 C). The choice is kept for jobs that post later while the page is
  open. Still to come, waiting on Jamie: a default route, who may change it, own team and In-House. Tests:
  `projects/__tests__/routes.test.ts`, `post-sheet.test.tsx`.
- **Budget pots, 2026-12-14** (Checklist 45). A fold on the owner's project page, before Activity: each pot's size and what is committed,
  held, spent and left (price plus Pantara's fee), the credits its plan used, a bar that turns amber at 80% and red when over, and the
  project's total on the fold's line. Owners and managers (within the owner's limit) add and change pots; the owner sets the managers'
  limit and undoes any change from the list under the pots. design/46 has the model.
- **Rules, 2026-12-14** (Checklist 7, 8, 10, 12). A fold after Budget pots: each Rule in a sentence ("AI assistants name cafe.co.uk in at
  least 60% of answers", "cafe.co.uk passes every website check"), what the last weekly check found, a switch, and what it costs in credits
  (the weekly AI answers it reads; the website check is free). Crossed, it tells the owner, or puts its work on the to-do list (Home's
  "Rule crossed" row, and Post the work / Not now on the Rule), or starts the work within the limits. Work held back shows why, and the first
  time it is the per-item limit, offers "Let Pantara AI spend up to £__ per job without asking?". design/46 has the model.
- **Monitoring, 2026-12-11** (client call 2026-12-07, always-on monitoring). A fold on the owner's project page switches two weekly checks:
  the website in the project's first reference link, and the AI answers of the brand whose own website that is (`seo/project-watch.ts`,
  `seo/ui/ProjectWatch.tsx`). They are Business analytics' own schedules (`seo.watchSite`, `seo.setWeekly`), so a switch in either place is
  the same switch. A website not checked yet is sent to its first check. Test: `seo/__tests__/project-watch.test.tsx`.
- **One count in the list and on the page, 2026-12-12** (tester on live: "2/8 done" on a project's page, "1 of 8" in the list, "7 Jobs").
  - The list (`planCountsOf`) read only plans tied by `project_id` and called a piece "being made" when any old run was still marked
    running. The page reads the plans cut in the project's conversations too (`agent/queries` `projectPlanIds`) and each row's newest run
    (`studio/ai-queries` `aiWorksOf`). The list now reads both the same way, so done and all agree; Insights' picker counts raise bricks too.
  - "7 Jobs" was the posted jobs alone; the card's chip and the list's figure now say "jobs posted", beside the whole work's "x of y done".
  - "Every business needs these" knows the company set-up by its type (`LEG.EW.ENTITY`, the cut's set-up) or its scope as well as its title,
    and by more wordings ("Form the limited company", "Register as a sole trader", "Choose your legal structure"); a trademark or a bank
    account is not the set-up. Tests: `projects/__tests__/plan-counts.test.ts`, `standard-pieces.test.tsx`.
