# 22 · Group E results: Money (SCOPE)

Walked 2026-10-17 by tester E against local (`http://localhost:3000`, RAIL_FIAT=manual, no Stripe keys, no `USDC_TREASURY_ADDRESS`).
Headless Playwright, a separate context for each account. DB was read with `psql` read-only.
Accounts: **te-1@pantara.test** (TE Co 1 Ltd, poster/payer), **te-2@pantara.test** (TE Co 2 Ltd, holder/payee). Both joined through `/join`, verified their email, and passed an identity check that dev-ops recorded on `/ops/checks`.
Jobs (all posted by TE Co 1, accepted by TE Co 2):

| Job | Terms | Used for |
|---|---|---|
| J-RSAAABK | £1,000, held from posting | E1, E2 (full bank road), E7 |
| J-RSAAABM | £500, held on accept | E1 (left unfunded) |
| J-RSAAABN | £300, not held | E1 |
| J-RSAAABP | 200 USDC, held on accept | E3 |
| J-RSAAABQ | £400, held on accept | E5, holder hands it back |
| J-RSAAABR | £250, held from posting | E5, poster withdraws it (also the price edit in D2) |
| J-RSAAABS | £800, held on accept | E6, dispute split at £300 |

Screenshots: `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/testers/E/shots/` (abbreviated `shots/` below). The scripts are in the folder above it.

**Ledger:** every ref that touches these holds and payouts sums to 0. `select count(*) from ledger_balances where balance<>0` returns 0. Rows are quoted per flow below.

## ⚠ Tester error to undo (not an app defect)

While recording TE Co 2's payouts, my first operator script matched the wrong form. It recorded **Dev Co's £1,000 payout ("Dev Co current account") as `settled` with reference `PAYOUT-TE-0`** at 15:28:11 UTC. It also wrote a `payout:` ledger pair (company:devco −100000 / external:manual +100000) and an audit row.
Nothing was sent anywhere; only the record is wrong. The lead should judge whether Dev Co's data matters to another tester, and correct it if needed. I could not undo it read-only, and the UI has no way to reverse a settled payout.
The script was fixed after this: an act now runs only on the card that holds exactly one form and names the job.

## Results

| # | Result | Evidence | Cause |
|---|---|---|---|
| E1 | **FAIL** | **On post:** J-RSAAABK and J-RSAAABR got a `pending` hold the moment they were posted. **On accept:** J-RSAAABM/P/Q/S had no hold until TE Co 2 accepted, then a `pending` hold. **Not held:** J-RSAAABN never had a hold, invoice or ledger row; the job page says "No money is held through Pantara… pay TE Co 2 Ltd as agreed". **But:** (a) a hold funded before acceptance keeps `payee_company_id = NULL`, so the holder's /money left out £1,000 that its own job page showed as held (`shots/E8-te2-money-K-missing.png` vs `E8-te2-job-K-held.png`), and the payer's list read "to nobody yet". (b) The poster could edit the price of a funded open job: J-RSAAABR job price 30000, hold 25000 `held`, job page "OUTSTANDING £0 promised, not held" (`shots/E1-edit-price-held.png`). (c) The "from posting" hint says "You pay into the hold before the job goes on the market", but the job is listed unfunded at once. (d) On a not-held job the poster's confirm flash says "held funds release next". | `src/modules/money/events.ts:20-27`; `src/modules/jobs/acts/post.ts:110-126`; `src/modules/jobs/ui/post/PostDesk.tsx:22`; `src/modules/jobs/acts/move.ts:151` |
| E2 | **PASS** (with a SHOULD) | **Fund:** "Fund it · bank transfer details" → "Pay by bank transfer quoting PT-J-RSAAABK-ADAE… Pay into: Pantara Ltd (TEST ACCOUNT)…" (`shots/E2-fund-instructions.png`). **Receipt:** the operator's "Confirm it arrived" (BANK-TE-0001) writes `fund:` custody:manual +100000 / external:manual −100000. **Ticks:** delivered → holder confirms → poster "Confirm it is done" → `release:` custody −100000 / company:TE2 +97500 / platform:fees +2500 (2.5%). **Operator release:** "Releases to confirm" reads "Do not send it to their bank now"; "Confirm the release" (REL-TE-0001) makes the job `paid` and writes `rail_release_ref`. **Payout:** TE2 added an account and requested £974 + £1; the operator recorded both `settled`, giving `payout:` company −97400 / external +97400 and −100 / +100. Over-balance refused: "Only £0 is available in GBP…" (`shots/E2-payout-over-balance.png`). Final /money: paid to you £975, sent to your bank £975 (`shots/E2-te2-money-final.png`). **SHOULD:** the £1 payout was accepted *before* the operator confirmed the release, while the same screen said "Pantara is confirming it" (`shots/E2-payout-before-release-confirmed.png`). | `src/modules/money/acts/payouts.ts:40-44` (balance counts the release-intent booking) |
| E3 | **PARTIAL** | **Road works:** funding gives memo PT-J-RSAAABP-E43A; the operator confirms by hash; `fund:` custody:usdc +20000 / external:usdc −20000; release gives company +19500 / fees +500 (USDC); the operator confirms with a hash; INV-2026-00005 is 200 USDC; TE2 requested a USDC payout of 195 and it was recorded settled. **Fails:** (a) no treasury address is configured, so the payer never sees one. The list row says "to the address in the instructions"; the instructions say "an operator gives you the address", with no channel to get it (`shots/E3-usdc-instructions.png`). (b) A USDC wallet destination is saved with `rail = manual`. The operator card reads "0x1111… · Bank transfer" and the payout books **external:manual** in USDC (`payout:01a14a7c…`) (`shots/E3-ops-usdc-payout.png`). (c) The USDC release card tells the operator "Their bank gets it". | `src/modules/money/ui/money/Door.tsx:53`; `src/core/ports/rail.ts:38-39`; `src/modules/money/ui/money/WherePaid.tsx:27`; `src/app/(operator)/ops/money/page.tsx:82` |
| E4 | **PARTIAL** (code read for misconfig) | Locally there is no card button anywhere. The fund button reads "Fund it · bank transfer details", so there is **no dead button**. But nothing says plainly that card payment is unavailable, while several screens offer it: the paid-in label "Bank, card or neobank", the custody text "Funded by card, it sits with the payment provider…", the hold notification "bank transfer, card or USDC, as the job allows", and the operator banner "Card payments move on their own". In code, `RAIL_FIAT=stripe` without `STRIPE_SECRET_KEY` is not refused at boot. `stripe()` throws a raw Error, so the payer would see "Something failed on Pantara's side. Quote PT-…" instead of "card payment is not available". | `src/modules/jobs/ui/post/PostDesk.tsx:124`; `src/modules/jobs/ui/job/parts.tsx:141,148`; `src/modules/money/events.ts:35`; `src/core/env.ts:54-62`; `src/core/ports/rail.ts:48` |
| E5 | **PASS** | **Hand back:** J-RSAAABQ was held at £400; TE2 handed it back → hold `refunded`, reason "the holder handed the job back"; listed under "Refunds to send"; the operator's "Returned to payer" (RFND-TE-0001) set `rail_release_ref`. **Withdraw:** J-RSAAABR was funded before anyone accepted; the poster withdrew it → `refunded`, reason "the poster withdrew the job"; recorded as RFND-TE-0002. Ledger for both: `refund:` custody −X / external +X; no fee taken. The payer's /money showed "Waiting on the refund to be sent" (`shots/E5-te1-money-refund-owed.png`). One wording flaw is filed under E8 (refunds labelled "paid"). | none |
| E6 | **PARTIAL** | **Money right:** the poster disputed → hold `frozen`. A split of 900 was refused: "The payee's share cannot exceed the £800 held." (`shots/E6-split-exceeds.png`). A split of 300.00 → `split:` custody −80000 / fees +750 / company:TE2 +29250 / company:TE1 +50000 (balanced; the remainder goes to the payer's balance and shows as £500 "ready to pay out"). After the operator confirmed, the invoice is INV-2026-00006 for £300. **Screens wrong:** the payer's /money lists the split job at **£800** "released to TE Co 2 Ltd" and counts it in "paid by you £1,800" (true figure £1,300) (`shots/E6-te1-money-split-confirmed.png`). The job page and the holder's list read "£292.50 … after the fee on £800" (the fee was on £300). After the decision the job is `confirmed` and the page says "Both confirmed", though the poster disputed it. "Ready to pay out £500" is explained as "What was paid to you". | `src/modules/money/queries.ts:44,56` (paidOut / sendingFromYou sum the whole hold amount); `src/modules/money/ui/HoldList.tsx:53,67`; `src/modules/jobs/ui/job/parts.tsx:187`; `src/modules/money/acts/settle.ts:226` |
| E7 | **PASS** | Issued only at `job.paid`: INV-2026-00004 (work, £1,000, billed by TE Co 2 Ltd to TE Co 1 Ltd) and INV-F-2026-00004 (fee £25, billed by Pantara to TE Co 2 Ltd). PDF downloads return 200 `application/pdf` (`%PDF-`); the text matches the page. TE1 sees only the work invoice. TE1 opening INV-F gets a 404 page and a 404 for the PDF. USDC (INV-2026-00005, 200 USDC) and split (INV-2026-00006, £300) invoices are correct. Note: design/08 says the fee is invoiced "to the payer", but the code bills the payee, who bears the fee. The code seems right and the doc stale. | `src/modules/money/acts/settle.ts:161-165` vs `design/08-payments.md:110` |
| E8 | **FAIL** | Every figure links to its list (`/money#fund`, `#held-for-you`, `#paid-in`, `#settled`, `?tab=payouts`), and the holder's and payer's figures agree on the plain accept-then-fund roads (K after release, P). Disagreements: (1) the holder's /money left out the £1,000 held on J-RSAAABK while its job page showed "HELD £1,000"; the payer's row read "to nobody yet" (E1 cause). (2) The split is overstated by £500 on the payer's side (E6). (3) Refund rows read "· paid 17 Oct 2026", on both sides, for money that went back to the payer. (4) An open, unaccepted funded job (J-RSAAABR) reads "Waiting on the release". (5) The "You owe" caption reads "Accepted, not paid in yet" for on-post holds nobody has accepted. The Assistant repeats the wrong "Paid by you: £1,800". | `src/modules/money/queries.ts:13`; `src/modules/money/events.ts:22-26`; `src/modules/money/ui/HoldList.tsx:48`; `src/modules/money/queries.ts:44,56` |
| E9 | **FAIL** | Plans are visible (`shots/E9-premium-before.png`). Buying Operator gives a `pending` subscription with reference PT-PLAN-OPERATOR-8059. The operator's "Payment received" activates it: plan=operator, caps 50/20/10 unlock, period_end +30d. A fresh company got 2000 credits and spent one (`credit_ledger` grant 2000, spend −1 → 1999). **Fails:** (a) **TE Co 2, already granted 360 Standard credits this month, paid for Operator and still has "359 of 2000"**; no Operator grant is written until next month (`shots/E9-te2-upgrade-credits.png`). (b) The plan payment instructions give **no bank account**, even though bank details are published, and say "the hold shows as held" for a subscription (`shots/E9-premium-pending.png`). (c) The £48 received writes no `ledger_entries` row and no invoice. | `src/core/ports/engine.ts:48-56`; `src/modules/premium/acts/plans.ts:147-160` (no grant on activate); `src/modules/premium/acts/plans.ts:47`; `src/core/ports/rail.ts:25` |
| E10 | **PARTIAL** (code read; bank details are set locally and not unset) | Jobs: with no bank details, `/ops` shows the task "Bank details to publish: Payers choosing bank transfer see no account to pay into. Publish the account on Host settings." The payer reads "The account to pay into has not been published yet; ask support for it, quoting the reference." With details set, the payer sees the account (walked). **Fails:** the Premium manual path never reads `bank_details`, so a plan payer gets only a reference and is never told the account is missing. | `src/app/(operator)/ops/page.tsx:36`; `src/modules/money/acts/fund.ts:62-63`; `src/modules/premium/acts/plans.ts:47` |

**Totals: PASS 3 (E2, E5, E7) · PARTIAL 4 (E3, E4, E6, E10) · FAIL 3 (E1, E8, E9) · BLOCKED 0.**

## Defects, ranked

### MUST

1. **A hold funded before acceptance never gets its payee, so the holder's Money page leaves out held money.**
   - Repro: post with "from posting", fund it, have the operator confirm, then accept as another company.
   - Expected: the holder's /money "Owed to you / held" includes it, and the payer's row names the holder.
   - Actual: `holds.payee_company_id` stays NULL. The holder sees "Nothing is held for your work right now" while its job page says HELD £1,000, and the payer sees "to nobody yet". It corrects itself only at release.
   - Cause: `src/modules/money/events.ts:22-26` updates payee only for `pending` holds; `holdsOf` filters on `payee_company_id` (`src/modules/money/queries.ts:13`).
2. **The price of a funded open job can be edited, and the hold stays at the old amount.**
   - Repro: J-RSAAABR, held at £250 from posting; Edit, price 300, Save → "Saved".
   - Expected: refused while held, or the difference becomes owed.
   - Actual: the job and market show £300, the hold is £250, and the page says "OUTSTANDING £0 promised, not held". A holder would accept £300 and be paid from £250.
   - Cause: `src/modules/jobs/acts/post.ts:110-126` checks only `open`/no holder; `events.ts:22` ignores non-pending holds.
3. **A paid Premium upgrade grants no credits that month.**
   - Repro: a company spends one credit on Standard (grant 360), then buys Operator and the operator confirms.
   - Expected: Operator's 2000 credits, or the difference.
   - Actual: "Credits left this month 359 of 2000".
   - Cause: the grant is keyed by month only (`src/core/ports/engine.ts:48-56`), and `activateNow` (`src/modules/premium/acts/plans.ts:147-160`) writes no grant.
4. **The payer's Money page overstates a dispute split as fully paid to the holder.**
   - Repro: an £800 hold split at £300.
   - Expected: paid by you £300 to the holder, with £500 back in your balance.
   - Actual: the row shows £800 "released to TE Co 2 Ltd" next to INV-2026-00006 (£300); "paid by you" is £1,800 instead of £1,300; the Assistant repeats it.
   - Cause: `src/modules/money/queries.ts:44,56` and `src/modules/money/ui/HoldList.tsx:53` use `h.amount`.
5. **Premium bought by bank transfer gives no account to pay into.**
   - Repro: /premium → Choose Operator.
   - Actual: "Pay by bank transfer quoting PT-PLAN-OPERATOR-8059. An operator confirms receipt and the hold shows as held." There is no account, even though one is published, and a plan has no "hold".
   - Cause: `src/modules/premium/acts/plans.ts:47` uses only `r.says` from `src/core/ports/rail.ts:25`; the `bank_details` lookup exists only in `src/modules/money/acts/fund.ts:62`.

### SHOULD

6. **USDC payer is never given an address.**
   - With `USDC_TREASURY_ADDRESS` unset, the row says "to the address in the instructions" but the instructions say "an operator gives you the address". There is no channel to get it, and the operator is not warned that it is missing.
   - Cause: `src/modules/money/ui/money/Door.tsx:53`, `src/core/ports/rail.ts:38-39`, `/ops/settings` and the `/ops` overview (no task for it, unlike bank details).
7. **A USDC payout destination is saved as rail `manual`.**
   - The operator sees "Bank transfer" for a 0x wallet, and the ledger books `external:manual` in USDC.
   - Cause: `src/modules/money/ui/money/WherePaid.tsx:27`, a hidden `rail=manual` for every currency.
8. **A payout can be requested and sent before the operator confirms the release.**
   - "Ready to pay out £975" shows next to "Pantara is confirming it"; a £1 payout was accepted.
   - Cause: `availableBalance` counts the release-intent booking (`src/modules/money/acts/payouts.ts:40-44`; booked at `src/modules/money/acts/settle.ts:118`). Either gate on `rail_release_ref`, or stop calling it "being confirmed".
9. **Refunds are labelled "paid <date>" on both companies' Money pages.**
   - Cause: `src/modules/money/ui/HoldList.tsx:48`, where `released_at` is set by `refundIntent` too.
10. **After a split decision, the job says "Both confirmed" and "after the fee on £800".**
    - Neither is true: the poster disputed it, and the fee was on £300.
    - Cause: `src/modules/money/acts/settle.ts:226` (job set `confirmed`); `src/modules/jobs/ui/job/parts.tsx:187`; `src/modules/money/ui/HoldList.tsx:67`.
11. **Card is offered in words but never available, and is never said to be unavailable.**
    - Instances: "Bank, card or neobank", "Funded by card…", the hold notification, and "Card payments move on their own".
    - With `RAIL_FIAT=stripe` and no key, funding throws a generic fault instead of a plain refusal, and `env.ts` does not refuse that combination.
    - Cause: `src/modules/jobs/ui/post/PostDesk.tsx:124`, `src/modules/jobs/ui/job/parts.tsx:141,148`, `src/modules/money/events.ts:35`, `src/core/env.ts:54-62`, `src/core/ports/rail.ts:48`.
12. **The "from posting" hint promises something that does not happen.**
    - It says "You pay into the hold before the job goes on the market, so whoever looks at it sees the money is there."
    - In fact the job is listed unfunded at once, and the holder's view before accepting does not show whether it is funded.
    - Cause: `src/modules/jobs/ui/post/PostDesk.tsx:22`.

### COULD

13. **A not-held job's confirm flash says "held funds release next".** Cause: `src/modules/jobs/acts/move.ts:151`. The holder's "It settles when the other side confirms too" also omits the operator step on manual and USDC (`move.ts:145`).
14. **A plan payment of £48 writes no ledger entry and no invoice.** Cause: `src/modules/premium/acts/plans.ts:147-160`.
15. **Several money captions are slightly off:**
    - "You owe · Accepted, not paid in yet" covers on-post holds nobody has accepted.
    - An open funded job reads "Waiting on the release".
    - The split remainder is explained as "What was paid to you".
    - The USDC release card says "Their bank gets it" (`src/app/(operator)/ops/money/page.tsx:82`).
16. **Custody copy says bank-transfer money "sits with Pantara".** design/08 §regulatory says Pantara never holds funds on its own books. Legal should see the wording. Cause: `src/modules/jobs/ui/job/parts.tsx:141,148`.
17. **The poster's "Confirm it is done" releases money in one click, with no confirm step.**
18. **On "Confirm it arrived", the payer's instruction reference (PT-…) is overwritten in `holds.rail_ref` by the bank reference.** It survives only in the audit row.
19. **design/08:110 says the fee invoice goes to the payer; the code bills the payee.** The code looks right; the doc should change.
