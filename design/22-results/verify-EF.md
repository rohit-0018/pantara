# 22 · Verification of E (money) and F (talk, network, societies, search)

Checked 2026-10-17 by verifier EF against local `http://localhost:3000` (RAIL_FIAT=manual, ENGINE_ADAPTER=rules, no Stripe key, no `USDC_TREASURY_ADDRESS`), at HEAD `fe3e918`.
Method: headless Playwright with one context per account, read-only `psql`, and screenshots in
`/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/verify/EF/shots/`. The scripts are in the folder above it.

**Accounts.** All were made through Join, verified their email, and passed an identity check that dev-ops recorded on /ops/checks:

| Account | Company | Handle |
|---|---|---|
| ve-ef1@pantara.test | VEEF Co 1 | `veef-1` |
| ve-ef2@pantara.test | VEEF Co 2 | `veef-2` |
| ve-ef3@pantara.test | VEEF Co 3 | `veef-3` |
| ve-ef4@pantara.test | VEEF Co 4 | `veef-4` |

**Jobs.** All were posted by VEEF Co 1 unless noted:

| Job | Terms | What it ended as |
|---|---|---|
| J-RSAAABD | £1,000, from posting | taken by Co 2 |
| J-RSAAABE | £500→600→650, from posting | still pending |
| J-RSAAABF | 200 USDC, on accept | |
| J-RSAAABG | £800, on accept | split at £300 |
| J-RSAAABH | £300, not held | |
| J-RSAAABJ | £400 | handed back |
| J-RSAAABL | £250, from posting | funded, taken by Co 4, handed on to Co 3 |
| J-RSAAAB3 | | Co 2's room-only job |
| J-RSAAAB4 | members-only | |
| J-RSAAACC | | Co 2 → Co 3 link job |
| J-RSAAACD | | cut from a conversation |

The society is `veef-guild` (owner Co 2).

**State left behind.** The operator acted only on cards that carry these job codes or the VEEF payout accounts. On /ops/settings I **set the USDC address to `Base (test) · 0xTESTTREASURY000000000000000000000000000001`**, which the brief allows. Clear it if it should not stay. The bank details were not touched.

**Ledger.** Every ref that touched these holds and payouts sums to 0. `select count(*) from (select ref from ledger_entries group by ref having sum(amount)<>0) x` returned **0** after every step.

## Results

| ref | verdict | evidence (incl. ledger rows) | cause file:line |
|---|---|---|---|
| E-1 (MUST) payee of a hold funded before acceptance | VERIFIED | J-RSAAABD was funded and confirmed (`fund:` custody:manual +100000 / external:manual −100000) while payee was NULL. Co 2 accepted and `holds.payee_company_id` became veef-2. Co 2's /money shows "£1,000 is held for you … Owed to you · 1". Co 1's row reads "to VEEF Co 2". It also follows a hand-on: J-RSAAABL (held £250) went Co 4 → Co 3 and the payee moved to veef-3. Co 3's /money lists it and Co 4's no longer does. | fixed in `src/modules/money/events.ts:28-31,46-49` |
| E-2 (MUST) price edit on a funded job | VERIFIED | On J-RSAAABL (held £250), editing the price, currency or terms each gives "The money for this job is already held at its price, so the price, currency and payment terms stay as they are…". The DB is unchanged (price 25000, hold 25000 held). | `src/modules/jobs/acts/post.ts:118-124` |
| E-3 (MUST) upgrade grants no credits | VERIFIED | Co 3: `grant:2026-10` +360, Studio cut −4 → 356. Bought Operator, and the operator pressed "Payment received". The new row `grant:2026-10:operator` +1640 makes /premium read "Credits left this month 1996 of 2000". (See new defect N4 on `balance_after`.) | `src/modules/premium/acts/plans.ts:78-89` |
| E-4 (MUST) payer page overstates a split | STILL BROKEN (residual) | After the operator confirmed, the main figures are right: "£1,300 paid by you", and the J-RSAAABG row reads £300 with "split: £500 credited to your Pantara balance". The Assistant also says £1,300. **But** between the decision and the operator's confirmation, the payer's Paid tile reads **"£800 released to the holder, being confirmed · 1 job"**, though only £300 left the payer (shot `ef1-money-after-split.png`). Ledger `split:` custody −80000 / company:veef-2 +29250 / platform:fees +750 / company:veef-1 +50000 (sum 0). | `src/modules/money/queries.ts:60` (`sendingFromYou` sums `r.amount`, not `r.paidMinor`) |
| E-5 (MUST) plan bank transfer gives no account | VERIFIED | /premium → Choose Operator: "Operator is £48 a month. Pay by bank transfer quoting PT-PLAN-OPERATOR-2298. An operator confirms when it arrives. Pay into: Pantara Ltd (TEST ACCOUNT) · sort code 00-00-00 · account 00000000. The plan starts when the payment is confirmed…". There is no "hold" wording. (N7: the pending block that stays on the page later repeats the reference but not the account.) | `src/modules/premium/acts/plans.ts:41-46` |
| E-6 (SHOULD) USDC payer gets no address | STILL BROKEN (operator half) | **Payer half fixed.** With no address published, funding says "The address to send to has not been published yet; ask support for it, quoting the memo." Once published on /ops/settings, "Show instructions again" says "Send 200.00 USDC with memo PT-J-RSAAABF-995E… Send to: Base (test) · 0xTEST…". **Still open:** /ops raises no task for a missing USDC address (it does for bank details). With none published, the payer's row still says "to the address in the instructions". | `src/app/(operator)/ops/page.tsx:36` (bank only); `src/modules/money/ui/money/Door.tsx:53` |
| E-7 (SHOULD) USDC wallet saved as `manual` | VERIFIED | The new USDC destination is stored with `rail=usdc`. The operator card reads "0x2222… · USDC". The payout books `payout:01a14afd…` company:veef-2 −19500 / **external:usdc** +19500 (USDC). | `src/modules/money/acts/payouts.ts:22` |
| E-8 (SHOULD) payout before the operator confirms a release | VERIFIED | J-RSAAABD was released (`release:` custody −100000 / company:veef-2 +97500 / fees +2500), with `rail_release_ref` NULL. /money shows "£975 released to your balance, being confirmed" and "Ready to pay out £0". A £1 payout gives "Only £0 is available in GBP". After "Confirm the release" (REL-VEEF-0001): £975.01 refused, £974 accepted, then £2 refused ("Only £1"). The settled payout books company −97400 / external:manual +97400. (The *payer's* split remainder is not gated: see N3.) | `src/modules/money/acts/payouts.ts:41-46` |
| E-9 (SHOULD) refunds read "paid" | VERIFIED | J-RSAAABJ was handed back. Both sides read "Waiting on the refund to be sent". After "Returned to payer" (RFND-VEEF-0001), both read "· returned 17 Oct 2026". Ledger `refund:` custody −40000 / external:manual +40000. | `src/modules/money/ui/HoldList.tsx` |
| E-10 (SHOULD) after a split: "Both confirmed" / "fee on £800" | STILL BROKEN (holder list) | **Fixed on the job page.** "An operator decided the dispute: split. VEEF Co 2 gets £292.50 after the fee; £500 is credited to your Pantara balance", "TWO TICKS CLOSE THIS 1 of 2", "Closed by: An operator's decision", "Released: An operator split it". **Still wrong:** the holder's /money row reads **"£292.50 after the 2.5% fee on £800"**. The fee was on £300. | `src/modules/money/ui/HoldList.tsx:68` (uses `h.amount`) |
| E-11 (SHOULD) card named but unavailable | STILL BROKEN (operator banner) | **Fixed:** the post form, job page and hold notification say "Bank transfer, from any bank or neobank" ("Fund it on Money (bank transfer, from any bank or neobank)"). The custody text omits card. `env.ts` refuses `RAIL_FIAT=stripe` without a key (code read). **Still there:** /ops/money opens with "Card payments move on their own." on a host with no card rail. | `src/app/(operator)/ops/money/page.tsx:59` |
| E-12 (SHOULD) "from posting" hint | VERIFIED | The hint now reads "You pay into the hold as soon as it is posted. The job is on the market at once; its page says whether the money has arrived yet." (Note: a would-be taker's view says "How the money stands is shown to the two sides", so only the poster sees it. That is consistent but thin; see N10.) | `src/modules/jobs/ui/post/PostDesk.tsx` |
| E-13 (COULD) confirm flash on not-held / holder's settle sentence | STILL BROKEN (holder half) | **Fixed:** not-held J-RSAAABH, poster's confirm: "Both sides confirmed. It is on both records." No hold and no ledger rows. On held jobs it says "…released to the holder's Pantara balance; an operator confirms it." **Still:** the holder's "Confirm delivery" says "It settles when the other side confirms too." on manual/USDC, with no operator step. | `src/modules/jobs/acts/move.ts` (holder confirm sentence) |
| E-14 (COULD) plan payment: no ledger/invoice | STILL BROKEN | The £48 Operator payment (PLAN-VEEF-0001) wrote 0 `ledger_entries` rows for veef-3 and no invoice. | `src/modules/premium/acts/plans.ts:74-90` |
| E-15 (COULD) money captions | STILL BROKEN (1 of 4) | **Fixed:** "You owe · Asked of you, not paid in yet". The open funded job reads "Waiting on somebody to take the job". The USDC release card says "Their wallet gets it when they ask for a payout". **Still:** the split remainder sits under "Ready to pay out … What was paid to you". | `src/modules/money/ui/money/WherePaid.tsx:36` |
| E-16 (COULD) custody copy "sits with Pantara" | STILL BROKEN | "Funded by bank transfer, it sits with Pantara until it is released or returned." Unchanged; this is for legal to judge against design/08 §regulatory. | `src/modules/jobs/ui/job/parts.tsx:141` |
| E-17 (COULD) one-click release | STILL BROKEN | "Confirm it is done" still releases in one click. There is now a warning beside it ("any held money goes to the holder and cannot be taken back"). | job controls |
| E-18 (COULD) PT reference overwritten | STILL BROKEN | J-RSAAABD `holds.rail_ref` was PT-J-RSAAABD-E5C8 and became `BANK-VEEF-0001` after "Confirm it arrived". | `src/modules/money/acts` (recordFunding) |
| E-19 (COULD) design/08 fee invoice | VERIFIED | design/08:111: "platform fee invoiced by Pantara to the payee". | `design/08-payments.md:111` |
| F M-1 archive drops later messages | VERIFIED | Co 2 archived the DM ("Archived. It comes back to your inbox, unread, when somebody writes.", `archived=t`). Co 1 wrote. Then `archived=f` for Co 2, notifications went 14→15 ("VEEF Co 1: new message"), and the Inbox shows "1 unread … 1 new". | `src/modules/messages/acts/conversations.ts` |
| F M-2 removed member searches the room | VERIFIED | Co 3 joined veef-guild, Co 2 posted "VEEF room secret: anyone free next week…", and Co 3's Inbox search found it. After Co 2 removed Co 3, both Inbox search and /search return nothing. | `src/modules/messages/queries.ts` |
| F S-1 room job "on the market now" | VERIFIED | "Posted as J-RSAAAB3 to the room. Only its members see it; it is not on the market." | `src/modules/jobs/acts/post.ts` |
| F S-2 requests page lacks job invitations; society invite can't be declined | VERIFIED | Co 4's /inbox/requests listed "Invited to take a job · VEEF Co 1 invites you to take J-RSAAAB4…, at £120" with Accept / Decline / Look first, and the Inbox count was 1. Decline wrote `state=declined` with decided_by and decided_at, and Co 1 was told "VEEF Co 4 declined J-RSAAAB4". The society invitation had "Decline", which wrote `society_invites.state=declined` with decided_by/at. | `src/app/(member)/inbox/requests/page.tsx` |
| F S-3 cards don't name the subject | VERIFIED | "VEEF Co 4 offers to take J-RSAAABL, VEEF held edit 250." / "VEEF Co 1 asks you to introduce them to VEEF Co 3." / "VEEF Co 1 is introduced to you by VEEF Co 2." | same |
| F S-4 conversation → job raw id | VERIFIED | J-RSAAACD's description is the edited terms plus "Agreed in a conversation between VEEF Co 1 and VEEF Co 2." The page says "Agreed in your conversation with VEEF Co 1 · open the thread". In the thread, `J-RSAAACD` is a link to `/jobs/J-RSAAACD`. | `src/modules/messages/acts/conversations.ts` |
| F S-5 Wire offers members-only jobs | VERIFIED | The composer's `jobId` lists only J-RSAAABL and J-RSAAABE (public, open). Members-only J-RSAAAB4 is absent. | `src/modules/feed/ui/wire/Composer.tsx:26` |
| F S-6 intro room: one rule holds everyone; target not asked | VERIFIED | Co 2 agreeing gives "VEEF Co 3 is asked now". No 3-company room exists until Co 3 presses "Accept and open the room". Co 3's rule was worked_with, yet Co 1's room message was `delivered` and seen by Co 2 and Co 3. Co 1's direct DM to Co 3 was still `held` in a separate 2-company thread, which is correct. | `src/modules/messages/acts/conversations.ts` |
| F S-7 network filter relabels counterparties | VERIFIED | dev-owner /network?min=5000: Tessellate no longer appears as a line, and there are 0 "vouched for, no job yet" lines. | `src/modules/network/queries.ts` |
| F S-8 room hit links to the directory | VERIFIED | /search hit href is `/societies/veef-guild#room`. | `src/modules/search/queries.ts` |
| F S-9 refusal reason optional; refused invite stays | VERIFIED | Refuse with the `required` attribute stripped gives the server's "Write why they are refused; they are told the reason." With a reason, Co 3 is told "…did not admit you · VEEF S9: … You can apply again when a runner invites you." The invite becomes `withdrawn`, the page offers no Apply ("Ask a runner … for an invitation"), and the "Refused:" line cleared after the door changed to open. | `src/modules/societies/acts/society.ts` |
| F C-1 attachment label/filename | VERIFIED | "Attachment · PDF · under 1 KB", and the download is `attachment="attachment-f12c91c8.pdf"`. | `src/app/f/[id]/route.ts` |
| F C-2 bad `?since=` crashes | VERIFIED | `/search?q=veef&since=notadate` renders the search page. | |
| F C-3 unknown handle path wording | VERIFIED | "No company has the handle no-such-handle-zz." | |
| F C-4 network CSV | VERIFIED | Columns "total GBP","total USDC"; days yyyy-MM-dd. | |
| F C-5 network vs pair counts | VERIFIED | Network: "4 jobs on the line". Pair page: "5 jobs between you · 2 confirmed, 1 handed back; the network counts only those on the line". | |
| F C-6 job-invitation decision who/when | VERIFIED | `job_invitations.decided_by` set and `decided_at` 18:04:17. | |
| F C-7 wording/plurals | VERIFIED | /societies has no "1 members" / "THE 1 WENT". The vote wording was not re-walked, and no company name ending in s was available for the possessive. | `src/ui/words.ts` |
| F C-8 vote default threshold | VERIFIED | The new-room form defaults to 1 and explains why. | |
| F C-9 removed member / new owner not told | VERIFIED (removal) | Co 3 got "You were removed from VEEF Guild". A hand-over was not walked. | |
| F C-10 security offers digest | VERIFIED | Settings › Notifications has 7 categories with each/digest/off. Security is not among them. | |
| F C-11 held count stale after saving Anyone | VERIFIED | Right after saving, without a reload: "Enforced when a message is sent, not just shown." The message became `released`. | |
| F C-12 read on render | VERIFIED | Opening the thread cleared its unread (Inbox 4→2) through the client act. Read state is still per company, which is unchanged and a design choice. | `src/modules/messages/ui/inbox/MarkRead.tsx` |
| X-1 edit price/currency/terms, pending vs held hold | VERIFIED | **Pending** J-RSAAABE: price 500→600 makes the hold 60000. Currency or terms give "This job already asks you to pay into a hold, so its currency and payment terms stay as they are; the price can still change." **Held** J-RSAAABL: all three are refused (E-2). See N2 for the reference that is dropped. | `src/modules/jobs/acts/post.ts:118-124` |
| X-2 payout impossible before the operator confirms a release | VERIFIED | See E-8. | |
| X-3 split shows only what left the payer; remainder to the payer's balance | VERIFIED after confirm (residual in E-4) | £300 row, "£500 credited to your Pantara balance", paid by you £1,300. Ledger company:veef-1 +50000. | |
| X-4 USDC funding names the published address | VERIFIED | See E-6. Ledger `fund:` custody:usdc +20000 / external:usdc −20000; `release:` −20000 / veef-2 +19500 / fees +500. | |
| X-5 Premium mid-month top-up; plan payment names the bank | VERIFIED | See E-3 and E-5. | |
| X-6 introductions need the target's own yes | VERIFIED | See F S-6. The `requests` rows are introduction accepted (Co 1 → Co 2 via Co 3), then introduction (subject_type request) Co 1 → Co 3 via Co 2, open until Co 3 accepted. | |
| X-7 archived threads come back on a new message | VERIFIED | See F M-1. | |
| X-8 hold payee follows a hand-on | VERIFIED | J-RSAAABL payee veef-4 → veef-3 after the poster's "Agree". | `src/modules/money/events.ts:46-49` |

**Counts: VERIFIED 40 · STILL BROKEN 10 · REGRESSED 0 · NOT CHECKED 0.** Partly-checked lines are marked in the evidence (C-7, C-9).

## New defects

### MUST
None found.

### SHOULD

**N2. Re-pricing a pending hold silently voids a reference the payer already has.** This risks a double payment.
- Repro:
  1. J-RSAAABE, from posting, £600. Co 1 presses "Fund it" and gets "Pay by bank transfer quoting **PT-J-RSAAABE-13BC**… Pay into: …".
  2. Edit the price to 650 and Save. The only reply is "Saved. 1 thing changed; the history shows it."
- Actual:
  - `holds.rail_ref` becomes NULL and the amount becomes 65000.
  - The job drops out of the operator's "Transfers to look for" (the card was there before), and the payer is offered "Fund it" for £650 again.
  - Neither side is told that the £600 reference is void.
  - The hold notification still says "Fund £500 for J-RSAAABE".
- Risk: a payer who already sent £600 quoting the old reference has no card the operator can match it to, and is invited to pay £650 more.
- Expected: refuse a re-price once instructions were given, or tell the payer in the edit reply ("the earlier reference PT-… is void; do not pay it; new amount £650") and keep the old reference visible to the operator.
- Cause: `src/modules/money/events.ts:27` (`rail_ref: null` on an amount change); the edit reply in `src/modules/jobs/acts/post.ts` (the edit act).

**N1 (the residual of E-4).** Before the operator confirms a split, the payer's Paid tile says "£800 released to the holder, being confirmed". Cause: `src/modules/money/queries.ts:60`, which should sum `paidMinor`.

### COULD

**N3. The payer's split remainder can be paid out before the operator confirms the split.**
- Repro: J-RSAAABG split, with `rail_release_ref` NULL. Co 1's "Ready to pay out £500"; "£500 requested to VEEF1 GBP account" was accepted, and the operator settled it (`payout:01a14aff…` company:veef-1 −50000 / external:manual +50000).
- `availableBalance` subtracts only the *payee's* unconfirmed share.
- It is the payer's own money and the operator made the decision, so this is arguably fine. It is still inconsistent with "nothing released is payable until the operator confirms it".
- Cause: `src/modules/money/acts/payouts.ts:45`.

**N4. `credit_ledger.balance_after` is wrong after the upgrade top-up.**
- Repro: Co 3's rows `grant:2026-10` 360/360 and `spend:decompose` −4/356 share one `at`, because they were written in one transaction. The top-up picked the grant as "last" and wrote 1640 → **2000**. The true figure is 1996.
- The screen sums `delta`, so it shows 1996 correctly.
- Cause: `src/modules/premium/acts/plans.ts:87`, which orders by `at` alone. The same pattern is in `src/core/ports/engine.ts:63` and `src/modules/seo/jobs.ts:27`.

**N5. A re-priced job still says the price never changed.** The job page's money road says "Promised · The price was fixed when the job was posted." while the same page lists "PRICE CHANGED £500 → £600 → £650". Cause: `src/modules/jobs/ui/job/parts.tsx:170`.

**N6. A USDC row with no published address still points at "the address in the instructions".** Cause: `src/modules/money/ui/money/Door.tsx:53` (part of E-6).

**N7. The pending plan block drops the bank account.** On /premium it reads "Pay by bank transfer quoting PT-PLAN-OPERATOR-2298. It starts when an operator confirms it arrived.", with no account. A payer who comes back later never sees the account again; it was shown only in the one-time reply. Cause: `src/modules/premium/ui/Hero.tsx:47`.

**N8. The introduction ask still promises the old one-step flow.** It says "if they agree, a room with the three of you opens", but the room now also needs the target's yes. Cause: `src/modules/network/acts/network.ts:29`.

**N9. Pair page and room "confirmed volume" count a split job at its full price.** Co 2 / Co 1 shows "Confirmed volume: £2,100", which counts J-RSAAABG at £800 where £300 was paid. Cause: `src/modules/pairs/queries.ts:61` (sums `j.price`).

**N10. A would-be taker cannot see whether a from-posting job is funded.** They see "How the money stands is shown to the two sides." The poster's hint ("its page says whether the money has arrived yet") is true only for the poster. SCOPE does not settle whether takers should see it. Cause: `src/app/(member)/jobs/[code]/page.tsx`.
