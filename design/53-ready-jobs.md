# 53 · Ready jobs, the owner's tick, and Pantara AI buying work

Checklist Part 4 items 52, 53, 54 and Part 5 item 59 (2026-12-17). Migration 0162. Rows in DEVIATIONS dated 2026-12-17.

## 52 · Every job reaches a person ready to work

`core/readiness.ts` `judge(facts, stage)` reads six things and says each in plain words, with what the owner does about it:

| # | Item | Read from | Ready when |
|---|------|-----------|-----------|
| 1 | A brief on the business | `business_notes` (fact; brand and preference for tone; rule for "keep to") and the venture brief's shared sections | at least one line on what the business does and one on how it sounds |
| 2 | Pantara AI's draft | the plan row the job came from: a preview row, or a row waiting on a Pantara AI piece (`studio_ai_works`) | made; "not needed" where Pantara AI makes no draft for that work |
| 3 | Access | `jobs.access` lines, suggested from the job's words (`core/access-needs.ts`) until the owner sets them | every line ticked given, or reached through a live Google or X connection |
| 4 | A "done" checklist | `jobs.criteria` | at least one check |
| 5 | A fixed price, held | price, `payment_terms.hold`, `holds.state` | a price, and money held or held the moment someone is approved |
| 6 | A deadline | `jobs.deadline` | set |

Two stages. **Post** (Pantara AI's suggestions posted from the confirm sheet, `studio.postPlan`): the checklist, the price and a deadline
are required; a row with no date of its own is posted with the estimate the sheet showed (`chainDues`). **Start** (an ask approved,
`jobs.decideCounterOffer`, or a job taken directly, `jobs.accept`): all six. While anything is missing the job stays with the owner
(`not-ready`, the refusal names what is missing) and, for Pantara AI, with Pantara AI: it asks the owner instead of approving.

The gate holds jobs posted under the owner's tick (the sheet, a Rule). A job from the job form is the owner's own words and shows the same
readiness on its page without being held (DEVIATIONS 2026-12-17). Paying outside Pantara stays the owner's choice: it holds nothing back
for their own approval, but Pantara AI never approves such a job by itself.

## 53 · "Ready to work" on the job page

`jobs/ui/job/ReadyToWork.tsx`, read by `jobs/ready-queries.ts` `readyPanelOf(jobId, viewer)`: the owner sees it from posting, the
worker from the moment they are approved (accepted, delivered, disputed, confirmed, paid), nobody else. It sits first in the side column
on a phone and above the offers on a desktop; anchor `#ready`.

- The brief, in three short lists (what the business does, how it sounds, keep to). The owner adds a missing line in place (the business
  memory's own act, `agent.keepNotes`).
- Pantara AI's draft: its title, an excerpt, and **Download the draft** at `/jobs/<code>/draft` (owner and holder only; the piece's own
  download).
- Access: the worker sees each line given or not; the owner ticks what is given, adds a line, or says none is needed (`jobs.setAccess`;
  the worker is told what was just given).
- Done means, and how success is measured; the price and its money; the deadline.
- The terms line: who confirmed them, when, the version, and that any dispute is judged on what is written there.

## 54 · The owner confirms before a job is posted

The existing confirm-before-post sheet (`projects/ui/PostSheet.tsx`, design/35) now shows, per job, the title, what is handed over (the
deliverables), the "done" checklist, **how success is measured** (Pantara AI's suggestion from the row's test of demand or the plan's own
measure, `studio/terms.ts measuresFor`; each line editable or removable), the due date and the price, plus the access the worker will need.
Above the button: **"I've checked these, and any dispute will be judged on what's written here."** The button stays off until it is ticked.

The same tick is on every other way a plan posts (the plan page's Post form, the project's Post buttons) and on a Rule's form. Without it
`studio.postPlan` and `studio.postAfterAi` refuse (`unconfirmed`). The Studio conversation cannot tick for the member: `confirmed` is never
offered to the model (`agent/catalogue.ts`), so a plan asked to be posted in chat is refused with a link to the sheet.

Each posted job gets a `terms_confirmations` row (kind `post`): the person, the time, the terms as posted (title, deliverables, checks,
measures, price, currency, deadline) and their version (the first 16 hex of their sha256, `core/readiness termsVersion`), and a
`job.terms_confirmed` event.

**Rules.** A Rule set to Start (`projects.setRule`, `projects.switchRule` on) needs the tick on its work; it is stored as a `rule`
confirmation of the work's version. A job the Rule posts by itself (`studio.postRuleWork` with `__auto`) is recorded as a `post`
confirmation in the name of whoever ticked, pointing at that tick (`via_id`). When the Rule's work changes, its version changes and the
Rule cannot post until it is ticked again; posting from the to-do list takes the tick there.

## 59 · Buys work

1. **Posts once ready.** `studio.postPlan` judges the post stage, then writes the job with its checks, measures, price, deadline and
   suggested access, following the sheet's routing (Market, one company, a society).
2. **Shortlists.** On every ask (`job.take_requested`, `job.counter_offered`, `job.counter_decided`) `jobs/events` rewrites
   `job_shortlists` from `jobs/shortlist.ts`: jobs confirmed with the owner, the owner's vouch, vouches from the owner's partners, an
   invitation, jobs confirmed in the field, on time against late, the score as the owner may see it, a shared society, and the asked price.
   Each pick carries up to four reasons. The offer board puts Pantara AI's pick first with its reasons; the to-do list's recommendation
   names them.
3. **Approves within the limits.** `studio.buyWork` (every 15 minutes) looks at jobs posted under a tick in one of the owner's projects,
   once the asks have had a day or three have come in. It approves the first pick, in the seat of the person who ticked, when the ask is
   at the posted terms, the job is ready to start, and the price with Pantara's fee fits under the pot's per-item limit (the plan's pot,
   else the project's) and the pot is not spent. Otherwise it asks the owner once, with its pick, the reasons and why it asks (a seat that
   may no longer approve is a reason too). The approval, and the confirmation in step 5, go in Pantara AI's log (`ai.acted`) with the
   pot's rule that allowed it; the approval has an undo there (`jobs.cancel`, refused once money is held), the confirmation none.
4. **Holds, chases, checks.** The money is held as the owner chose (on acceptance, on posting). `jobs.chase` (hourly) chases once each:
   the owner a day after approval if the money is not paid in; the worker halfway to the deadline and a day before it. On every delivery
   `jobs/delivery-check.ts` checks every agreed check ticked by the worker, something handed over (file, link or note), and on time; the
   owner is told what it found.
5. **Releases or asks.** When every check passed and the price is inside the pot's per-item limit, Pantara AI confirms on the owner's
   side (`confirmations.automatic = 'checks_passed'`), which releases the money once both sides have confirmed. Otherwise the owner
   decides. **3 days** after delivery without an answer (`AUTO_APPROVE_DAYS`, Take-Rate §5.11) `jobs.autoApprove` confirms each side that
   has not, marked `no_answer`, ticks its checks, and the money is released as the fee rules say (unchanged); both sides are told, in
   words that follow the hold: released, never paid in, or none held. A
   dispute raised in time stops it.

## What is not built, and why

- Access is ticked as given, not handed over: Pantara does not pass passwords to a worker, and handing over an account through a
  connection needs the connectors' own approvals, which are the client's to apply for. A live Google or X connection counts as given.
- The delivery check reads what can be checked without opening the work (ticks, what came with it, the date); it does not judge the work.

## Tests

`jobs/__tests__/ready-pure.test.ts` (the six items, stages, the version, measures, shortlist order and reasons, delivery check, pot
limits), `jobs/__tests__/ready-jobs.test.ts` (the start gate, the panel's visibility, access, shortlist, approval within and above
limits, chasing, delivery check and release, automatic approval and a dispute stopping it), `jobs/__tests__/ready-ui.test.tsx` (the
panel for worker and owner), `studio/__tests__/confirm-tick.test.ts` (no post unticked; the stored confirmation; a Rule's tick carried
to the job it posts).
