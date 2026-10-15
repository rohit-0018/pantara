# Clarity review (2026-10-15) — what each screen says it is for, what is going on, and whose move it is

Rohit asked for a deep pass: "what is going on behind the scenes, what the screen is for, and what do I
need to do should be clearly stated and visible." A fresh agent read every screen as a newcomer
(signed out, owner, viewer, operator) and ranked ten changes. State of each:

| # | Change | State |
|---|---|---|
| 1 | Money tiles by direction: To fund now · Paid in, waiting · Held for you · Received · Paid out; "Available to pay out" says how it is derived | done (`money/queries.ts` `direction`, `money/page.tsx`) |
| 2 | One rule for whose move it is: an unfunded hold is the poster's move ("your move: fund £3,000 · Fund it") on the work list, the job page and the pair page; every waiting row says who it waits on | done (`workList` `move`/`waitsOn`/`fundingNote`, `JobSituation`, pair `what`) |
| 3 | A handed-back job no longer says "refunded" before the operator sends it: "Refund pending" / "owed back to you; an operator sends it and you are told" | done |
| 4 | Requests: "offers to take a job of yours" (it was "offers you a job") | done |
| 5 | One intro per page: the screen panel shows only its name and "What can I do here, and what do the words mean?"; the purpose line sits inside with the glossary | done (`ScreenNote`) |
| 6 | A closing sentence for every job that left the road, and "Your move: …" for every job on it | done (`modules/jobs/ui/JobSituation.tsx`) |
| 7 | Score and shortlist numbers spelled out | done (`RecordSections`, shortlist) |
| 8 | One state vocabulary everywhere (room header, search results, project rows) | done |
| 9 | Plans: a pending subscription shows amount, where to pay and the reference; "Fund it" says what it opens | done; renaming the "Operator" plan is a client decision (DEVIATIONS) |
| 10 | Operator pages: background tasks not "jobs", audit rows in words, cron in words, member states defined | done (`labels.ts` `cronWords`, `eventWords`, `actionWords`) |

The full per-screen table is in the agent's report (kept under `.data/qa2/`). Of the items below the ten, batch three did: inbox counters, the posting form's hold and up-front hints and currency price hint, settings naming (handle, link, credential links) and no role change for the only owner, network vocabulary, societies words, Race places and badges, SEO words, Studio words, directory "wants to be found for" and mutuals, welcome without field codes, Wire follow chips, the pair page's "who may open" sentence, and an operator landing on the operator pages. Done afterwards: job types narrow to the chosen field (`modules/jobs/ui/FieldAndType.tsx`), ordering by moving rows up and down (`ui/OrderList.tsx` on projects and the record's sections). Left: the seed's state-bearing titles (kept on purpose for the local test script).
