# Walkthrough · Week 2 — Work and money

Run on the latest build. `npm run journeys` scripts steps 1–8 (`tests/journeys/week-2.spec.ts`).

## Before
- `npm run check` green; `migrate status` shows 0001–0003 applied; `seed:system` run (fields, job types, cut templates).
- Two members with confirmed emails; the holder's identity check recorded passed by an operator (walkthrough 1, step 3).

## Script
1. **Post** (§Posting · 1–4, U1): `/jobs/new`, title, field, price `1,200.00`, two criteria, funds held when accepted → the job page shows the criteria and `£1,200`; `/market` lists it first.
2. **Edit and history** (§Posting · 7, U5): edit the title → the history shows "Edited · changed title" with your name and the time. Withdraw and re-post (§Posting · 8, 9): the old job stays readable with the reason; the new one links back.
3. **Market** (§The market · 1–4, 6, 7, U1, U5): search a word, narrow by field and price, sort by price; save a job; save a search and watch the notification arrive after `searches.evaluate` runs (worker or `/api/internal/jobs/run`).
4. **Match** (§A job · 3, 4, 5, 9, U1, U2): ask a question as the holder and answer it as the poster; propose different terms and refuse them; Accept → `/work` shows the job under "You are doing", with the card waiting on the poster to fund it. A second company's Accept is refused with "Somebody already holds this job". An unverified company is refused with "Pass an identity check".
5. **Fund** (SCOPE Held funds): poster `/money` → Fund it → a reference `PT-J-…`; operator `/ops/money` → Transfers to look for → type the reference → "Confirm £1,200 arrived" → poster's Held shows `£1,200`; holder sees "funded".
6. **Deliver and confirm** (§A job · U3): holder ticks each criterion if they want (ticks move no money), then "Declare done" from `/work` (the card opens a panel saying what it does, then "Declare done" in it); both confirm; the job reads "Both ticked" and the hold "release pending" (nothing says paid yet).
7. **Settle** (design/08, 13 A5): operator `/ops/money` → Releases to confirm → reference → "Confirm the release" → job "Settled"; holder `/money` Settled `£1,170` (2.5% fee), two invoices (`INV-…` to the payer, `INV-F-…` to the payee); each invoice page has "Download the PDF".
8. **Studio** (§The Studio · 1–11): "open a vegan bakery in Lisbon" refuses and names the nearest written-up trades; "Get my smart contracts audited and shipped to production" cuts from `audit-and-ship` and asks "Has this codebase been audited before?" ("No, never" fits four jobs); prices read "record too thin" until set; save, Post → a project with its dependencies, later steps blocked. "Build a swimming pool in my back garden in Miami" cuts six Construction & Trades jobs in order (demo field, 2026-10-23).
9. **Hand back and dispute** (§A job · 6; design/08 §Disputes): on a second job, hand back before delivery → refund queued; on a third, deliver and dispute → hold frozen → operator decides a split with a reason → both parties notified, ledger balanced.
10. **Projects** (§Projects · 1–8): make a project from posted jobs, set a dependency, try a loop (refused), the timeline reads from stored dates, totals derive from the jobs.

## Status 2026-10-14
Built and unit-tested: all of the above (`post.test.ts`, `work.test.ts`, `money.test.ts`,
`projects.test.ts`, `prices.test.ts`, `studio.test.ts`). Journeys script steps 1, 4–8.
Not yet: Stripe in test mode (needs the client's keys), invoice PDFs, society visibility
(week 3), the production restore drill and the staging journey (need Vercel + Neon access).

## Status 2026-10-23
Since 10-14: invoice PDFs are built (`/money/invoices/[number]/pdf`); per-criterion ticks are built; `/work` reads "You are doing" / "You are
waiting on" in bands; the operator's buttons are "Confirm £X arrived" and "Confirm the release". Fixed in the walkthrough of 10-23: a poster
who confirmed can no longer dispute; up-front % is said as the agreed term (nothing is released early); a held price must be payable the way
"Paid in" says; a withdrawn, expired or handed-back step leaves a project's cost and lets it finish; a renamed Studio plan keeps its name; a
saved search over several fields matches any of them. Still waiting: Stripe test keys, the USDC treasury address, bank details for payers,
the staging journey and the restore drill.
