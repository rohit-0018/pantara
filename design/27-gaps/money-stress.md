# Round 27: money stress test

Date 2026-10-18. A scenario runner drove the real acts (`src/modules/*/acts`) through randomised but valid sequences against a scratch database, `pantara_stress`. That database was created, migrated (`scripts/migrate.ts up`) and seeded (`scripts/seed-system.ts`) fresh for each seed, then dropped at the end. Nothing in `src/` was changed. `pantara_dev`, the :3000 server and the test databases were not touched.

Scripts are in the scratchpad, `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/r27m/`:
- `runner.mts`: the runner.
- `repros.mts`: the minimal reproductions below.
- `run.sh`: recreates the database, migrates, seeds and runs.
- `result-<seed>.json`: the raw results.

## Summary

| Seed | Steps | Jobs | Holds | Payouts | Invoices | Violation classes | Crashes or faults from acts |
|---|---|---|---|---|---|---|---|
| 1 | 5,000 | 640 | 472 | 148 | 383 | 11 | 0 |
| 2 | 3,000 | 419 | 298 | 36 | 248 | 10 | 0 |
| 3 | 3,000 | 387 | 281 | 67 | 235 | 10 | 0 |
| 4 | 3,000 | 370 | 288 | 62 | 276 | 11 | 0 |
| 5 | 3,000 | 386 | 297 | 99 | 240 | 11 | 0 |
| **Total** | **17,000** | **2,202** | **1,636** | **412** | **1,382** | 8 root causes (M-1 to M-8) | 0 |

**Setup:**
- 20 companies per seed, each with an owner whose identity check passed, plus 2 operators.
- `APP_ENV=test`, `MAIL_ADAPTER=outbox`, `RAIL_FIAT=manual`. GBP holds use the manual rail and USDC holds use the usdc rail.

**What was exercised:**
- **Posting:** post with the hold on accept, on post or none, in GBP and USDC. Prices include 1, 2, 3 and 999 minor units.
- **Job flow:** accept, counter-offer and decide, withdraw, expire (deadline forced past, then the `jobs.expire` handler), deliver, tick, confirm on both sides, dispute, hand back, and hand on (propose, poster agrees, receiver accepts).
- **Money:** fund, operator confirm receipt, decide dispute (release, refund or split), record release, record refund.
- **Payouts:** add a destination (GBP or USDC), request a payout (all, part, or available + 1), and operator records it as sent, settled or failed.
- **Plans:** subscribe, activate, cancel.
- **Chargebacks:** a Stripe `charge.dispute.created` webhook stored and processed through `processWebhook`, sent once, twice with the same event id, or as a second distinct event.

**Duplicates and races:**
- About 35% of money steps were fired as `Promise.all` of the same act twice. Variants: the same op id, two operators, or a conflicting second input (a different reference, or the opposite dispute decision).
- Race pairs:
  - confirm receipt ‖ withdraw
  - confirm receipt ‖ hand back
  - confirm ‖ confirm
  - dispute ‖ confirm
  - hand back ‖ deliver
  - accept counter-offer ‖ fund
  - payout of everything ‖ chargeback

**Invariants**, checked in SQL after every step:
- **I1:** every ledger ref sums to zero.
- **I2:** each company's ledger balance is at least 0.
- **I3:** each company's available balance (the `availableBalance` rule) is at least 0.
- **I4:** payouts granted are no more than the balance available at request time, including for concurrent pairs.
- **I5:** holds move only along the legal state machine. The amount is fixed once funded, the payee is fixed once settled, and a settlement reference is never overwritten.
- **I6:** every settled hold has exactly one work invoice (payee to payer, amount = payee share + fee) and one fee invoice to the payee when the fee is above 0. No other hold has an invoice.
- **I7:** no double ledger entries. Rows per ref are as expected, each hold is booked at most once for fund, release or split, and refund, custody for each hold matches its state, and each settled payout has exactly one ref.
- **I8:** the job state agrees with the hold state, the hold amount equals the job price, and the hold payee is the holder.
- **I9:** each operator act that changes state writes exactly one audit row, and duplicates write none.
- **I10:** each notification is sent once per event and person, and once per job for money notices.
- **I11:** each money event is written once per subject.
- **I12:** each company has at most one pending and one active subscription, and its plan matches its active subscription.
- **I13:** a chargeback books the whole charge, and a hold charged back while held does not then pay out.

**Held in every seed:** I1, I4, I5, I6, I9, I10 and I11, and I7 for everything except chargebacks.

The duplicate presses behaved well:
- No double fund, release, refund or payout booking.
- No second invoice.
- No second audit row.
- No repeated notice.
- No act crashed or wrote a fault.

The row-lock order (job, then hold) and the advisory lock that payouts take held under every race tried.

## Violations

Every class appeared in all 5 seeds except M-6, which appeared in seeds 1, 4 and 5. Each "Sequence" is the hand-minimised reproduction from `repros.mts`, run and confirmed. The "Observed" column is that run's output.

| Id | Severity | Sequence (minimal) | Invariant | Observed | Likely code location |
|---|---|---|---|---|---|
| M-1 | **High** | post (hold on accept) → accept → deliver → holder confirms → poster confirms *(hold still pending)* → poster fundHold → operator confirmReceipt | I8 | The job is `confirmed` and the hold `held`. £1,000 sits in custody with no way out: `recordRelease` is refused "held, not awaiting release", `decideDispute` is refused "not frozen", and `dispute` is refused "already confirmed". The confirm message itself said "settle it with the poster", yet funding is still offered and accepted. (Before funding, the job is `confirmed` while the hold is `pending`, also flagged.) | `jobs/acts/move.ts` `confirm` allows the job to settle over a pending hold. The `job.confirmed` listener in `money/events.ts` calls `releaseIntent`, which returns null for `pending`. `money/acts/fund.ts` `fundHold`/`markHeld` check only `holds.state`, never the job state, so a later funding lands on a finished job. |
| M-2 | **High** | post (hold on accept) → accept → deliver → poster disputes *(hold pending)* → poster fundHold → operator confirmReceipt | I8 | The job is `disputed` and the hold `held` (not frozen). `decideDispute` is refused "pending, not frozen" before the funding and "held, not frozen" after it. The money is stuck in custody and the dispute can never be decided. | The `money.freeze` listener in `money/events.ts` freezes only `state = 'held'`. `markHeld` does not freeze a hold whose job is already disputed. `decideDispute` in `settle.ts` accepts only `frozen`. |
| M-3 | Medium | post (hold none) → accept → deliver → poster disputes | I8 | The job is `disputed` for ever. There is no hold, so `decideDispute` (which takes a `holdId`) has nothing to act on, and `confirm` is refused "this one is Disputed". No act moves the job on. | `jobs/acts/move.ts` `dispute` allows a dispute without a hold. There is no operator act that decides a job without money. |
| M-4 | Medium | settled hold (funded, confirmed, `recordRelease`) → `charge.dispute.created` evt_E1 → `charge.dispute.created` evt_E2 (same hold) | I7, I2, I3 | The payee's balance went 97,500 → 0 → −97,500, with two chargeback refs on one hold. | `money/jobs.ts` `processWebhook` books under `chargeback:${w.event_id}`, keyed on the webhook event rather than the hold or dispute, and does not check for an earlier chargeback on that hold. |
| M-5 | Medium | post → accept → fund → deliver → dispute → `decideDispute` split (payee 400.00 of 1,000.00) → `recordRelease` → `charge.dispute.created` | I13 | Booked: `external +40000`, `PAYEE −39000`, `fees −1000`. The 60,000 refunded to the payer's balance is not reversed. The bank pulls back the whole 100,000, so the platform is short 60,000, and the payer recovers 60,000 twice (card chargeback plus Pantara balance, which it can pay out). | `money/jobs.ts` `processWebhook` books only `payee_minor + fee_minor`, and ignores the split remainder credited to `company:<payer>`. |
| M-6 | Medium | post → accept → fund → deliver → `charge.dispute.created` *(hold held)* → both confirm → `recordRelease` | I13 | Nothing is booked and the hold is not frozen. Only a fault is recorded ("nothing booked"). The hold then releases normally: the payee is credited 97,500 for money the bank already took back. | `money/jobs.ts` `processWebhook`, the `else if (h)` branch: it only faults, and does not freeze the hold or block release. |
| M-7 | Low (as designed, no recovery) | settled hold → payee asks for a payout of its whole available balance → operator `recordPayout` settled → `charge.dispute.created` (also the race: payout of everything ‖ chargeback, where both succeed) | I2, I3 | The payee's ledger balance and its available balance are both −97,500. The next payout request is refused with the text "Only −£975 is available". design/08 says the payee owes it, but nothing collects it and the negative figure is shown as is. | `money/jobs.ts` chargeback booking. `money/acts/payouts.ts` `requestPayout` wording. There is no recovery or adjustment act. |
| M-8 | Low–Medium | the owner presses `subscribe` (operator plan) twice at once → operator `activateSubscription` on both | I12 (and I9, by design) | 2 pending subscriptions with 2 different bank references (`PT-PLAN-OPERATOR-5448`, `-2DB7`). Both activations succeed and write 2 audit rows. The second activation cancels the first, so if both were paid, one paid month is lost silently. | `premium/acts/plans.ts` `subscribe`: the "pending" check is a plain read before the insert, with no lock and no partial unique index on `subscriptions(company_id) where state='pending'`. `activateNow` cancels other active subscriptions without a word. |

Notes on the violations:
- Plan payments write no ledger entries and no invoice. The plan's money is invisible to the ledger. This is an observation, not an invariant in this list.
- The chargeback cases (M-4 to M-7) ran on GBP holds of the manual rail standing in for card-funded holds. `processWebhook` does not look at `holds.rail`, so the path is the same one a Stripe hold takes.

## Acts that refused unexpectedly

None. No act returned a fault code, and the runner caught no exceptions. Every refusal fits one of these:
- **The second of a duplicate pair:** `not-held`, `already-held`, `not-delivered`, `already-decided`, `already-confirmed`, `not-frozen`, `insufficient`, `bad-transition`, `same-plan`, `already-cancelled`.
- **The losing side of a race.**
- **Deliberate over-requests:** a payout of available + 1, which is refused `insufficient`.
- **The runner's own choices:** ticking after confirming (`confirmed`), counter-offers at the same terms (`same-terms`), or a counter-offer on a funded job or one with instructions given (`funded`, `instructions-given`, which is the P2-10 rule working).

Three refusals are worth a look, though each is correct:
- `money.fundHold` → `price-changed` (3 times) when a counter-offer at a new price was accepted at the same moment. The refusal is correct, and its wording asks the payer to press again.
- `money.confirmReceipt` → `not-pending` ("That hold is cancelled") when the poster withdrew at the same moment. Correct: the transfer has to be returned by hand, and nothing flags it for the operator. This is related to M-1 and M-2: money arriving for a hold that can no longer use it has no queue.
- `money.requestPayout` → `insufficient` showing a negative amount (see M-7).

## Not covered

- The Stripe rail's checkout and release, which need keys.
- `jobs.edit` price changes on a pending hold. They were covered only through counter-offers.
- Re-post and invitations.
- The `money.release` and `money.refund` background jobs, which the manual and USDC rails hand straight back to an operator.
