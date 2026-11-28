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
