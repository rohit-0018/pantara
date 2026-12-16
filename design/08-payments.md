# 08 · Money: held funds, rails, fee, invoices

Source: SCOPE p4 "Held funds — Funds held against posted work and released when both sides
confirm"; "Payments — Crypto and neobank payment options, including the platform fee";
SCOPE p7 "Money and payments — Held funds, crypto and neobank payments, and a money
overview", "Invoices" (p4 Figure 3). The client SPEC excludes money; SCOPE adds it. The
founder's earlier ruling in the prototype notes: "beta moves REAL money" (`legacy/BRIEF-25.md`).

## The regulatory boundary (this shapes everything)

Holding other people's money against a future event is, in the UK, a regulated activity
unless the holder is authorised under the Payment Services Regulations 2017 / Electronic
Money Regulations 2011 or the money sits with a provider who is. Pantara is not
authorised. Therefore:

**Pantara never holds funds on its own books.** A "hold" is always a position inside a
regulated rail's account structure (a Stripe Connect payment captured to the platform's
Stripe balance with a delayed transfer, a Stripe-held stablecoin balance, or an on-chain
escrow contract where neither party nor Pantara has unilateral control). Our `ledger` is
a mirror and an audit trail, not custody. Payout timing and dispute outcomes are
instructions to the rail. The terms must say this plainly (legal input, SCOPE §09).

This is also why "neobank payments" is implemented as a *funding method* (a Revolut/Wise
business account paying by bank transfer or card into the rail), not as Pantara holding a
Revolut balance.

## The lifecycle

```
job posted (terms: hold on post | hold on accept | no hold)
      │
      ▼
hold.pending ──fund (rail checkout: card, bank transfer, USDC)──▶ hold.held
      │                                                             │
      │ withdraw/expire before funding → hold cancelled              │ job.confirmed (both)
      ▼                                                             ▼
   (nothing)                              ┌──── release: payee = price; platform = take rate (held on top) ──▶ hold.released → job.paid → invoice issued
                                          │
                       job.disputed ──▶ hold.frozen ──operator decides──▶ released | refunded | split
                       job.handed_back / withdrawn after funding ──▶ hold.refunded (full, fee not taken)
```

- **The take rate (Take-Rate doc, 2026-10-26; built 2026-11-09, 0074).** A hold is the job price **plus Pantara's fee**, paid by the
  buyer on top and held with it: `holds.fee_held_minor = takeRate(price)` (`core/money.ts`: 12% on the first 10,000 and 6% on the rest,
  at least 5, at most 50,000, nominal in every currency; each band rounds half to even), `holds.amount = price + fee`. The worker keeps
  the whole price. Release pays the payee the released part of the price and keeps `takeRate(part)`; whatever goes back to the buyer
  takes its fee with it (a split of £600 of £1,000 keeps £72 and returns £448 of the £1,120). The fee invoice (`INV-F-…`) goes to the
  **buyer**; the work invoice is the price. An edit of a hold not yet paid in re-prices the fee with it. `takeRateOnPart` gives the
  running-total fee for milestones and up-front parts, ready for when those are paid separately. Every place a price is typed says
  "Worker receives X · you pay Y including Pantara's fee". The fee is not a plan feature: Premium says it once for every plan.
- **USDC escrow holds keep the old model** (`fee_held_minor` null, `fee_bps` from the payer's plan taken from the payee at release): the
  contract can only take a flat share of what it releases. They go when crypto bricks become wallet-to-wallet with the fee in ordinary
  money (Money-Services doc). Holds made before 0074 also read as the old model, so nothing already held changes.
- **Not built yet from the Take-Rate doc:** the fee charged at posting (needs Stripe Payments), request-to-take and approval, the
  cancellation splits (buyer alone: fee kept, half to the worker; both: kept; worker: all back), auto-approve after 3 days, the 24-month
  introduction rule and account lock, the Funded badge, Escrow.com over $50k. DEVIATIONS 2026-11-09.
- `job.paid` is written when the rail confirms the release (`holds.rail_release_ref` set), not at release intent; between the two the dashboard shows "release pending" and a reconcile job repairs any gap (13 A5).
- A chargeback on a card-funded hold after release writes a `chargeback` ledger entry against the payee, flags the job and opens an operator queue item (13 C7).
  It is booked once per hold (`chargeback:<hold id>`), whatever the webhook event id (27 M-4), and reverses the whole charge: the payee's
  share and the fee from the payee and `platform:fees`, and a split's share from the payer's account (27 M-5). A release not yet
  confirmed is closed under the chargeback's reference, so the rail never sends it. While the money is still held or frozen the
  chargeback takes it out of custody and the hold ends `refunded`, so no later release or decision credits the payee (27 M-6). A company
  left below zero owes it: it is told "You owe £X after a chargeback", Money shows it as owed, and payouts wait until the balance is back
  above zero (27 M-7). A chargeback on a pending or already refunded hold books nothing and is raised as a fault.
- Money that becomes held on a job that already moved on goes where the job is: on a disputed job the hold is frozen at once (27 M-2);
  on a job both sides confirmed it is released at once, as the confirmation would have (27 M-1). Funding stays open after both confirmed,
  since the holder is still owed it.
- `env.ts` refuses `sk_test_` keys in production and `sk_live_` keys anywhere else (13 C8).
- Release requires both `confirmations` rows (the same condition that flips the job to
  `confirmed`); the `money.release` listener runs inside the same transaction that writes
  `job.confirmed`, so the two can never disagree.
- Every state change writes two `ledger_entries` rows (double entry) under one `ref`;
  a view `ledger_balances` must sum to zero per ref — a test asserts it after every act.
- Accounts: `external:<rail>` is the outside world, `custody:<rail>` the money held,
  `company:<id>` what a company can be paid out, `platform:fees`. Funding moves
  external → custody; release moves custody → payee (+ fees); refund moves custody →
  external; a split's remainder is credited to the payer's company account; a chargeback
  moves the amount back to external and debits the payee. A payer's company account
  therefore never goes negative for paying (money.test "accept creates a pending hold…").
- Events written outside an act (`job.paid`, `job.expired`, `plan.expired`, `hold.*`)
  go through `emitEvent`, which dispatches listeners like an act's `emit` does.

**Changes to a taken job (2026-12-15, Checklist 14-15).** Either side asks (`jobs.askChange`) to change the price, the deadline or the
"done" checklist; the other agrees or declines (`jobs.decideChange`); one ask stands at a time (`job_changes`, unique while proposed).
An agreed change applies at once, re-ticks only the checklist items whose words changed, and is a `job.change_decided` event: the job
page reads it under "The terms have moved" and the work invoice lists every change both sides agreed. A new price re-prices a hold that
is not paid in yet (money/events.ts, `ensureHold` on that event), its fee worked out again on the new total (item 14.1). The price stays
while a payment is on its way (a bank or USDC reference issued, or the payer said they sent it), and on USDC held in the escrow.
A card payment in the hold's (or extra's) currency for another amount (a checkout opened before the price changed, either way) is never
held: it is refunded by `money.refundPayment` and the payer told; if Stripe refuses or keeps failing, the payer is told an operator
returns it; one Stripe calls refunded already counts as returned (QA 15 Dec Q15-1). A refund that fails in passing (a 429 or 5xx) is
asked again after 1, 2, 4, 8 and 15 minutes, about half an hour in all, then is an operator's; any other refusal is at once (L-M4). The job's
money section (or /premium, for a cancelled plan's payment) tells the payer where each such payment stands: being returned, an operator returns
it, or returned (L-M2); one not settled two hours on reads as an operator's. /ops/money § Payments to return by hand lists those; the operator
refunds in Stripe and records it (`money.recordStrayRefund`, which emits `payment.refunded`). Another currency or a malformed amount is left for an
operator, never refunded, and the payer is told once that it is being checked. The old session is not expired.

**Money on top of a held job (2026-12-15, Checklist 14.2-14.4; `hold_extras`, money/acts/extras.ts).** The hold and the payment that
funded it are never re-priced: every page reads one hold per job, and a chargeback or a split acts on that one payment. What changes after
it is held sits beside it:
- *A higher price* (`rise`): the extra and the fee on it (`takeRate(new) − fee held`) are asked of the payer as their own payment;
  `jobs.deliver` refuses `extra-due` until it is in. A later agreed price replaces a rise not paid in yet.
- *A lower price*: the difference and the fee on it come off at once, from the newest rise paid in, then the hold (its `amount` and
  `fee_held_minor` go down). Card: refunded to the card that paid, part by part, each under the key `cut:{change}:{row}`
  (`money.returnCut`); bank transfer: onto the payer's Pantara balance. A partial refund's `charge.refunded` is not the hold's refund.
  Money § Payments lists each cut for the payer, read from those ledger refs (`cutsBackOf`; QA 15 Dec Q15-4).
- *A bonus* (`money.addBonus`, the payer alone, before they confirm, also after hand-in): its fee is `takeRateOnPart(total so far,
  bonus)` ($1,000 on $25,000 is $60). One waits at a time and may be dropped until paid.
- Paying in: card, its own checkout (`extra_id` in the metadata, never `hold_id`), held by its webhook; bank transfer, a reference
  the operator confirms under *Paid on top* on /ops/money (`money.confirmExtraReceipt`). USDC has none.
- Each extra follows its hold: released to the worker (price to them, fee to Pantara, its own work and fee invoices) when the hold is
  released whole; given back whole to the payer when it is refunded, split by a dispute, cancelled or charged back. Card: a transfer
  from the extra's own charge (`money.settleExtra`, transfer group `extra:{id}`; no Stripe account yet: asked again hourly by
  `rails.reconcile`); bank transfer: onto the company's Pantara balance, paid out as any balance is. A chargeback on an extra's own
  payment is raised for an operator, nothing booked.
- The job page shows them under *Paid on top*; the work invoice lists every one. Once the work is handed in, nothing but a bonus changes.

## Rails (port `PaymentRail`)

```ts
interface PaymentRail {
  name: "stripe" | "usdc" | "manual";
  createHold(h: Hold): Promise<{ checkoutUrl?: string; railRef: string }>;
  release(h: Hold, split: { payeeMinor: bigint; feeMinor: bigint }): Promise<RailResult>;
  refund(h: Hold): Promise<RailResult>;
  payout(p: Payout): Promise<RailResult>;
  verifyWebhook(req: Request): Promise<RailEvent>;     // signature + idempotency id
  reconcile(since: Date): Promise<RailEvent[]>;
}
```

| Rail | What it covers | How the hold works | Status in the month |
|------|----------------|--------------------|---------------------|
| `stripe` (Stripe Connect, UK platform account) | Card, bank debit, and **neobank-funded** payments (a Revolut/Wise business pays by card or bank transfer); payouts to any UK/EU bank incl. Revolut/Wise accounts; invoices; stablecoin checkout where Stripe offers it | Payment captured to the platform balance; transfer to the connected account (payee) is created only at release; refund before release returns to payer | Built and run on a Stripe sandbox 2026-12-11 (§A payee's Stripe account); off on the host. Real money needs the client's activated Stripe account. |
| `usdc` | Pay in USDC | As built (26 Q-22): a manual direct transfer. The payer sends the USDC to the treasury address (`USDC_TREASURY_ADDRESS`, or the operator's published `usdc_address`) quoting the hold's memo; an operator confirms the transfer by its transaction hash and the hold is `held`; release, refund and payouts are sent by an operator, who records each hash (core/ports/rail.ts `usdcRail`). No checkout provider and no contract. `RAIL_CRYPTO=off` offers no USDC. With `ESCROW_CONTRACT` set: the escrow contract on Arbitrum (ADR-016, §The USDC escrow contract below) | Manual rail built; escrow built, wired into every money flow and running on Arbitrum Sepolia; not audited |
| `manual` | Bank transfer agreed outside, confirmed by an operator with a reference | Hold is `held` when the operator records receipt; release/refund are operator acts | Built in week 2 as the fallback and for the demo walkthroughs |

Decision needed from the client (SCOPE §09 "Payment preferences: currencies, providers and
fees"): confirm Stripe Connect as the fiat rail, which stablecoin route, and the fee. Until
then the code runs the `manual` rail and the Stripe adapter in test mode.

## The USDC escrow contract (ADR-016, 2026-10-24)

`contracts/src/PantaraEscrow.sol` (v2) on Arbitrum. When `ESCROW_CONTRACT` is set, every USDC hold is held there; the
lifecycle above is unchanged and Pantara's agent key tells the contract as the job moves. Money leaves a deal only to its
payer's wallet, its payee's wallet or the fee treasury.

| Pantara | Contract | Code |
|---|---|---|
| poster presses Fund from wallet | the agent signs `Terms` (deal id = hash of the hold id, payer = the connected wallet, payee = the holder's USDC payout destination, amount, fee bps, deliverBy = deadline + 14 days) | `money.escrowTerms` |
| `hold.held` | the wallet approves and calls `fund(terms, signature)`; Pantara checks the receipt's `Funded` event for this deal and amount | `money.escrowFunded`, `markHeld` |
| `job.delivered` | the agent calls `delivered(id)`: the review clock starts | `money.escrowDelivered` job |
| `job.disputed`, frozen | the agent calls `dispute(id)`: the clock cannot release it | `money.escrowDispute` job |
| both confirm, or an operator releases | the agent calls `settle(id, amount)`; the payee's wallet gets it less the fee | `money.release` job, `escrowRail.release` |
| operator splits | `settle(id, share)`; fee on the share only; the rest to the payer's wallet | same |
| hand-back, withdrawal, take-back, refund decision | `settle(id, 0)`: all back to the payer's wallet, no fee | `money.refund` job, `escrowRail.refund` |
| hand-on of a held deal | refused: the payee's wallet is fixed in the deal; hand it back instead | `jobs.proposeHandOn` |

- The hold's reference is `escrow:<deal id>`; the release or refund reference is the settling transaction's hash.
- A release pays the wallets directly, so the shares credited to the two companies' balances are recorded at once as
  payouts already settled to those wallets (`paidToWallets`): no balance shows money a payout could send a second time.
  The payer's split share goes to the wallet that paid in, made a USDC destination if it was not one.
- `money.escrowWatch` (every minute): a deal funded on chain whose hold is still pending (the tab closed) becomes held;
  a settlement not yet on chain is asked again (every chain step is idempotent: a deal past it answers `already`); a deal
  settled on chain while Pantara still holds it (a party acted from their wallet, the review clock ran out) is a fault,
  raised once, never guessed into a job state.
- The fee is computed on chain exactly as `feeFor()` (whole cents, round half to even). A payment USDC refuses becomes
  `owed` and is withdrawn by its own address. Each key sends one transaction at a time, numbered from one count.
- Without the escrow (no `ESCROW_CONTRACT`) USDC stays the operator-confirmed rail above; a hold paid that way keeps it.
- `/faucet` (testnet only): 1,000 tUSDC and 0.001 ETH a claim, one a day per wallet and three per network address.

Proven by `src/modules/money/__tests__/escrow.test.ts` (every flow against a fake chain), `escrow-live.test.ts`
(`ESCROW_LIVE_TEST=true`: the acts and jobs against the deployed contract), `contracts/test` (Foundry: unit, fuzz,
invariants) and `contracts/script/sepolia-run.sh` (every contract path on Arbitrum Sepolia). Addresses in
`contracts/README.md`.

## Money dashboard (SCOPE Figure 7)

Four positions, each a query over `holds`/`jobs` for the viewer's company, each opening
the jobs behind it:
- **Owed to you**: your held jobs delivered or confirmed where you are payee, not yet released.
- **You owe**: holds you are payer on, `pending` (unfunded) or awaiting your confirmation.
- **Held**: funded holds in `held`/`frozen` where you are either side.
- **Settled**: released holds, by period.
Plus payment requests (holds awaiting your funding), payouts, invoices.

The four states as drawn (pantara1 pass, 2026-10-23; `state-queries.ts`, `queries.ts` `stateRows`): they are one whole, so
**Held** on the state chips is `heldNow`, funded holds whose work is not yet delivered (delivered work is under Owed or Owe);
the road's Held stop still counts every funded hold both ways. Each tile is the amount its figure sums (a unit test checks
it). The door shows the net, settled (received less paid out) plus owed minus owing, per currency. Each state opens
`/money/<owed|owing|held|settled>`; `/money/assets`, `/money/cascade` and `/money/pending` ("Still to come": work paid outside
Pantara, frozen holds, releases being confirmed, refunds on their way) are the other views. "When it moves": held for you,
released to you, outstanding (holds not funded yet plus outside-Pantara work you hold, under way) and up front (the agreed
up-front share of jobs you hold). Jobs posted with `hold: "none"` have no hold, so they are in none of the four states; the
door says how many there are. Whose rows count is one function each (`viewerHolds`, `viewerJobs`): the viewer's company's,
demo or not, until the shared demo-row rule replaces them. The market's up-front offer leaves demo rows out, as every market figure does.

What the screens say (money-clarity pass, 2026-10-17):
- A hold released by both ticks but not yet sent on (`releasePending`) is no longer "held": the lists show it under Paid,
  tagged "Being sent" (payer: "released; Pantara is sending it to <holder>"; payee: "on its way to you"). `paidIn` and
  `heldForYou` keep their meaning; the lists read `paidInHeld`, `heldForYouNow` and `beingSent`.
- Under the take rate a payee's figures are the whole price and a payer's say "including Pantara's fee"; a USDC escrow hold's payee figures are still net of its bps fee ("after the 2.5% fee on £X"). In your
  bank names a requested payout, so paid to you = ready to pay out + payout requested + sent to your bank.
- A delivered job waits on the missing tick, never on the poster by default; "releases" is said only when the other tick is in.
- An unfunded hold never pushes the holder to deliver: My Work and the job page read "Waiting for <poster> to fund"; Mark
  delivered stays, as a quiet button, "at your own risk until it is funded".
- The operator's queue of references handed out is "Transfers to look for": opening the instructions is not a claim to have paid.

## Invoices

Issued automatically at `job.paid`: from payee to payer, number `INV-<year>-<seq>`, amount,
fee line (platform fee invoiced by Pantara to the payee, who bears it out of the price, as a separate `INV-F-…` where the
fee is charged), currency, PDF rendered by a job (`@react-pdf/renderer` or HTML→PDF via
Playwright in the worker) to a file, downloadable from `/money/invoices/[number]`, listed
on both companies' Money pages. VAT handling is a field on the company (`vat_number`,
`vat_rate`) applied to the fee line only — **legal/accounting input pending**.

## Disputes and the frozen hold

`job.disputed` freezes the hold. An operator decision (`money.decideDispute`) is the only
way out: release, refund, or split (payee share in minor units). The decision writes
`admin_actions` with the reason, shown to both parties. "How held funds are handled when
the two sides disagree" is a SCOPE §09 input; the default above is what ships until the
client says otherwise.

## The paying component of the score

Released within 3 days of `confirmed` counts as on time. Fully automatic rails release
at confirmation, so the component measures funding promptness: the payer who leaves holds
`pending` past the job's acceptance loses points. Implemented as a query over `holds`.

## Edge cases the tests cover

- Fund twice (double webhook) → one `held` transition, second is a no-op by `event_id`.
- Release when rail call fails → hold stays `held`, job stays `confirmed`, a job retries
  with backoff, dashboard shows "release pending" (never prints "paid").
- Currency mismatch between job and payout destination → payout refused with reason.
- Fee rounding: fee = `round_half_even(price × bps / 10000)`; payee = price − fee; test
  with 1, 3, 999 minor units.
- Refund after partial payout → impossible by construction (payout only from released).
- Dispute opened after release → refused ("already paid"; use a report).
- Operator decides a split that exceeds the hold → refused.
- Rail webhook for an unknown hold → stored, flagged, fault written, never 500.

## Release versus payout, said to people (2026-10-17)

A release moves the held money from custody to the holder's **Pantara balance** (`ledger_entries`, `ACCOUNT.company(payee)`). It is not a transfer to their bank. On the manual and USDC rails the operator *confirms* the release (`money.recordRelease`, reference kept on the job; that is when `job.paid` is written and the invoice issued). The money reaches a bank only through a **payout** the holder asks for (`payouts`), which the operator sends and records.

2026-12-11 (design/44 B14): the job says a released hold is in that balance, never "paid out"; an escrow release says the wallet.

Screens must say exactly that.
- **Ops › Money:** "Releases to confirm" with a "Confirm the release" button and "do not send it to their bank now". "Payouts asked for" is where money is sent.
- **/money:** "released to your balance, being confirmed".
- **Refunds:** these do leave Pantara (`ACCOUNT.external`), so "send it back and record the reference" is right for them.

Until 40c8c22 the operator page said "Send the money to the payee" at release. An operator following it would have paid the holder twice: once at release, and again when the holder asked for a payout of the same balance.


## Investor plans (Capital Tab doc; built 2026-11-25, 0091)

- Investor £199 a month or £1,099 for six months; Investor Pro £499 or £2,749; per company, in GBP (user direction 2026-11-25). Paid
  through the same rail as the company plans (Stripe checkout, or a bank transfer the operator confirms on /ops/money), its id riding in
  `hold_id`; `money/jobs` finds it in `investor_subscriptions` and writes `plan.payment_received`, which premium turns on.
- A flat subscription for access, the same whatever is invested: never a fee per investment or a share of a raise (the flat-fee rules).

## The raise fee (Capital Tab doc, 2026-10-26; built 2026-11-09, 0074)

- Any job posted in the Capital field (`CP`) is a raise, from the Studio or the form (`jobs/acts/post.ts writeJob`). Only an accepted
  raiser (a passed raiser check for the company, 0090; before it, the investor check) posts one; a job cannot be moved into or out of Capital by an edit.
- A raise is listed at **the amount it seeks** and **holds nothing**: `payment_terms.hold = "none"`, so investors' money never passes
  through Pantara and no take rate applies.
- Pantara's charge is the flat **£1,000 raise fee**, the same whatever the amount and never refunded on the outcome
  (`jobs/raise-fee.ts`, `jobs/acts/raise.ts chargeRaise`). **House includes two free raises for life**, counted per company in
  `capital_raises.free`; the third onwards, and every raise on another plan, gets a Pantara invoice `INV-R-…` (kind `raise`, `issued`)
  and a notice. With no card rail yet it is owed from posting and recorded paid by an operator like any manual payment.
- Never: a success fee, a share of the raise, a fee per investment, interest. Investor plans (£199 / £499) and the Capital tab itself are
  not built yet.

## Owed to Pantara: the fee on work paid outside (Take-Rate §5.8; built 2026-11-11, 0078)

"The fee is on the full price however it is paid." A job with hold `none` holds nothing, so before this its fee was never charged and
choosing "paid outside" skipped the take rate. Now (`modules/money/acts/owed.ts` writes, `modules/money/owed.ts` reads):
- **When:** the job is taken (`job.accepted`), the moment a held job asks for its money. The poster gets an invoice `INV-F-…` (kind
  `fee`, `hold_id` null, state `issued`) for `takeRate(price)`, due 14 days later (`invoices.due_at`), and a notice. A raise (`CP`) pays its
  flat raise fee instead (also due in 14 days now); a job priced 0 owes nothing; one fee per job.
- **Handed back** before delivery, by the holder or taken back by the poster (only possible once the work is overdue, 27 S-2): the
  unpaid invoice is voided (§5.10, the worker cancels or fails: everything back, fee included). Cancelled by the buyer, alone or with
  the worker (§5.9, below), the fee invoice stays owed: the introduction was made. Half to the worker is not paid on an outside fee.
- **A new price both sides agreed** (`job.change_decided`): an unpaid fee invoice is voided and issued again on the new price, naming
  the one it replaces, always keeping its due date (an overdue fee stays overdue and its notice says so; QA 15 Dec R-24); voided with none
  issued, the poster is told. A reprice and an operator's mark-paid take the same `owed:<job>` lock, and a paid invoice is never voided (R-20).
  A transfer quoting the replaced number is recorded against the replacement (/ops shows "replaces INV-F-…"). The operator states the
  amount received: short of the invoice, nothing is recorded paid and a fault names both numbers; over, it is recorded paid and the extra
  raised for return; after the replacement is paid, it is raised as a possible duplicate. A fee voided with no replacement is refused in
  plain words. `voidOwed` takes the same `owed:<job>` lock. A fee already paid is not re-issued: an
  operator fault is raised and the poster told; the difference is settled by hand (QA 15 Dec Q15-3).
- **Paying:** a bank transfer quoting the invoice number; an operator records it on /ops/money § Owed to Pantara (`money.recordOwedPaid`,
  with the reference, kept in `paid_ref`) or voids it with the reason (`money.voidOwed`, `void_reason`); the company is told either way.
- **Overdue:** posting (every path through `writeJob`) is refused with the invoice named and a link to /money#owed until it is paid.
  Members see every unpaid one on Money § Owed to Pantara; the invoice page shows the due date and how to pay.
- **Said where it is chosen:** the posting form's "paid outside" line and the job page both say the fee still applies and when it is invoiced.

Not built: the fee at posting rather than at acceptance (§5.1), the 24-month introduction rule and its account lock (§5.5), card payment of
an owed invoice (Stripe Invoicing), VAT on the fee.

## Funded (Take-Rate §6; built 2026-11-11)

A job whose hold is `held` while it is open (the poster chose "held from posting" and paid it in) carries a green **Funded** mark on its
card and its page (`jobs/ui/FundedMark.tsx`), and the Market's door has a sixth reading, Funded (`?funded=1`; `marketWhere.funded`,
`doorOf` counts it). The mark and the reading never change the order of a list. Not built: Escrow.com for job money over $50k (§6), Stripe's
90-day holding limit.

## Watch (Take-Rate §8 anti-circumvention; built 2026-11-11)

/ops § Watch lists leads, computed on each visit (`admin/watch-queries.ts`), never verdicts:
- **Priced far below the market:** open jobs under 40% of the lower quartile their field and currency settled at in the last year (from
  at least 3 settled jobs).
- **Pairs whose work stopped:** two companies with 2 or more settled jobs together and nothing posted between them for 60 days.
- **Withdrawn after people asked:** companies that withdrew 2 or more jobs in 90 days after another company opened, asked or offered terms.

Money § Owed to Pantara shows Pantara's bank details (Platform settings) beside the invoices. Not built from §8: card up to $5k with bank
above, contact details shared before approval, a score hit for withdrawing after requests, flags for repeat cancelling pairs.

## Competitions (built 2026-11-11, 0081)

A competition's prize is a job's price held from posting (`hold: on_post`), with the take rate on top as for any held job, so the winner
receives the whole prize. The hold has no payee until the pick: `jobs.pickWinner` emits `job.accepted`, and `ensureHold` writes the winner
as payee; the release follows the two confirmations (the pick is the poster's). A competition nobody entered expires and its money is
returned as an expired job's is. A competition is never "paid outside": `writeJob` overrides the terms.



## A payee's Stripe account (built 2026-12-11)

A job funded by card is paid out by Stripe, straight to the payee's own Stripe account. The card payment sits on Pantara's Stripe
balance; releasing sends the payee's share and leaves the fee behind.
- **Setting it up:** Money, Payouts, "Get paid by Stripe" (`money.connectStripe`, the owner; `core/ports/connect.ts`, Accounts v2). It opens
  the account and goes to Stripe's own page, which asks for identity and bank details; Pantara never sees them. Coming back
  (`/api/stripe/return` → `money.checkStripe`) marks it ready only when Stripe says it can be paid; `sweepStripeAccounts` asks again every
  hour. One account covers every currency. Countries: UK, EEA, Switzerland, US, Canada (`core/connect-countries.ts`). The account is kept
  sealed as a `payout_destinations` row with rail `stripe`; nobody can type an account id in.
- **Releasing** (`money.release`): a transfer out of the charge that funded the hold, so it does not wait for the card's money to clear.
  With no account yet the payee is told once (`hold.needs_account`) and the release waits; it goes by itself when the account is ready.
  Stripe is asked for an earlier transfer first, so a hold is never sent twice.
- **The balance:** what Stripe sent is booked as a settled payout too, so it cannot be paid out a second time. `money.requestPayout`
  refuses a Stripe destination.
- **Money going back:** a split and a cancelled job return the buyer's share to the card (`returnPart`), whether or not the payee has an
  account. It goes back once: the release runs again when the payee's account is ready, often after Stripe's one-day retry key has lapsed,
  so `money.release` skips a share already recorded as paid back, and `returnPart` asks Stripe for a refund tagged with the hold before
  making one (review of #73).
- **Waiting, said where it waits** (live QA 2026-12-11): a hold whose release waits for the payee's account carries `needs_account`;
  the job, its money road, My Work and Money say it waits for the payee to set up Stripe (the payee: "set up Stripe under Money →
  Payouts"), never "an operator confirms it". /ops/money marks it "Waiting for X to set up Stripe; Stripe sends it by itself once
  ready" and keeps the manual confirm under "Send it by hand instead", recorded before anything is sent outside Stripe (a confirmed release is never sent by Stripe after); while Stripe itself is sending, no hand path is offered. A release
  Stripe refuses (the payment settled in another currency) keeps Stripe's sentence as `hold.needs_operator` and /ops/money shows it.
- **The buyer is told at once** when their share goes back to the card (`payout.card_refund`, once per hold), and Money lists it under
  "Refunds to your card", not as a payout asked for. A split with nothing for the payee reads as returned to the poster.
- **Said as it is** (live QA 2026-12-12 #29 to #38): `needs_account` is read from the payee's account the moment the hold is released, so
  nobody is told Stripe is sending it to an account that is not ready. Whatever Stripe sends or returns by itself (a release, a split's
  shares, a full refund to the card) is never "an operator confirms it": /ops/money lists it as Stripe's (`byStripe`), with no hand
  path while Stripe sends, the dispute form says the payer's share goes back to the card, and the job says Stripe is
  returning a refund. Money's payments list a card's share going back as a refund to the card, never a payout to the bank, and "Refunds to
  your card" lists full refunds too. Cancelled together, the job reads the price returned and the fee kept.
  Cancelled by the buyer alone, its tile and money road read "Cancelled by <buyer>": the price back to the card (sent once Stripe
  returned it, `payer_paid_back`), half the fee to the worker (or waiting for their Stripe account), the fee kept; never "Split" or
  "Released" (QA 2026-12-12 #44). Money says the same: its chip "Cancelled, price back" / "Cancelled, half the fee", its list "cancelled:",
  and its steps end "Cancelled by the poster" then "Price back to you" / "Half the fee to you", never "Both ticked done". A hold the payer's bank charged
  back (`charged_back`) never reads Prepaid, and the job tells both sides, the payee what it owes, instead of "nothing more to do".
  A reader who cannot know whether it was paid in (a third company once the job is taken or withdrawn) reads only the terms, "Held
  from posting", never Prepaid (tester 2026-12-12 #1).
- **Pending account:** Money → Payouts asks Stripe again whether an unverified account can be paid (at most once a minute per company),
  and while Stripe is still checking it reads "Stripe is checking your details; this can take a minute."
- **Chargebacks** name only the payment, so the hold is found by it. One that arrives before its payment's own event is applied is
  retried by the queue until that payment is recorded (live QA 2026-12-11: Stripe's instant-dispute test card did this); one that still
  matches no hold when its retries run out is raised for an operator.
- **A limit:** a payment that settled in another currency than the job's (dollars into a pound account) cannot be sent on by Stripe;
  an operator sends it by hand. A bank account in that currency on Pantara's Stripe account lets later payments go by themselves. A buyer
  paying in their own currency on Stripe's page is fine: the hold still settles in the job's currency.
  The settled currency is read by a queued job (`money.readSettlement`) right after the payment is held, so the job page says an
  operator sends it from the moment both confirm (QA 2026-12-12 review); the note never applies to a refund, which Stripe returns.
  A split of such a hold stays the operator's whole, the card's share included.
- **Stripe refuses or stalls** (QA 2026-12-12 review): a 400 or 402 on a Stripe release or refund is kept as `hold.needs_operator` with
  Stripe's words; anything else (401, 403, 404, 409, 429, 5xx, network, a read) is retried. Every Stripe call times out after 20 s.
- **The operator's hold** (`operatorOwns`, one rule for the screens and the jobs): Stripe's sentence kept, or a release or refund unsent
  an hour after it was decided (after the payee's first account, for one that waited for it). Once seen, it is written down and stays
  the operator's. Stripe is then only asked what it already sent (`sentRef`, reads only): a transfer or refund found is recorded, nothing
  is sent. A hand record is refused while Stripe sends it or a Stripe job for the hold is mid-call, records Stripe's reference instead
  when Stripe already sent it, and is refused when Stripe sent it to a payee with no live account left. Known limit: an hour turning in
  the milliseconds between the last check and Stripe's reply; the next look finds what Stripe sent.
- **A card payment that settled in another currency:** both sides read why on the job and in Money ("The card payment settled in GBP, not EUR, so
  Stripe cannot send it on"), not only the operator on /ops/money (PAY-42).
- **Unpaid checkouts:** `checkout.session.completed` holds money only when `payment_status` is `paid`; a delayed method is held by its
  `payment_intent.succeeded`.
- **Switching on:** `RAIL_FIAT=stripe` with both Stripe secrets. The webhook needs `checkout.session.completed`,
  `payment_intent.succeeded`, `charge.refunded` and `charge.dispute.created`.
- Tests: `money/__tests__/connect.test.ts`; on a real sandbox, `STRIPE_LIVE_TEST=true npx vitest run stripe-connect-live stripe-live`.

## One total: what a plan and a project come to (Checklist 28, built 2026-12-16)

The checklist: "these numbers must match the project page exactly". One café showed four totals: the cut card's sentence (frozen at cut
time), the board (no fee), the chat's sum (fee in it) and the project's "Planned" or "Worth" (posted jobs and the plan's rest apart).

- **One sum.** `studio/money.ts` `planMoney(plan, posted)` is the only place a plan's money is added: the cut's stored total, the
  budget check and fitting, the board and its head, the plan page, the chat's `studio_plan` and cost chart, the project page and the
  Projects list all read it.
- **Which rows.** A job paid in money (`paidInMoney`) is every row that is not a raise (its fee is the raise's own), not the owner's own
  job, and not a piece Pantara AI makes for credits (`paidInCredits`). A preview's build is money: postPlan posts it to the market.
- **Posted rows** count at their job's price now (`postedJobs`); a job withdrawn, expired or handed back does not count.
- **The fee is in every total.** Pantara's fee is added per job (`takeRate`, banded per job, so summed and never taken on the total;
  none on a USDC job held in escrow). Each total says what it is: "£X with fee", with "£X work + £Y Pantara's fee" beside it.
- **The budget** is compared with what is paid, fee in it; fitting to a budget scales the estimates so the jobs and the fee on each come
  within it. A suggested raise covers the same figure.
- **The cut card** keeps no money figure in its sentence ("the jobs come to more than your budget of £X" only when over); the figure is
  read live from the board.
- **A project** is its plans' totals plus any live job posted to it outside a plan (`projects/plan-figures.ts` `projectMoney`).
- **Every read fills the plan the same way**: `planById` estimates without a viewer as the plan's owner, so a total read with no viewer
  (the Projects list) matches the page.
- Tests: `studio/__tests__/one-total.test.ts`, with the board, chart, budget and Summary tests updated to the fee-inclusive figure.

## Cost to start and payback (Checklist 28, built 2026-12-16, 0152)

The checklist: "Show the full cost to start: rent, deposit, stock, the cash needed to survive until the business breaks even, and fees.
Show the profit on each item and the date it pays for itself. These numbers must match the project page exactly."

- **The figures** are the plan's `economics`: what one item is, its price and cost to make, the items sold a month at first and once
  settled, the months between, rent a month, other running costs a month (staff, bills, insurance), the rent deposit and the first stock.
  The cut gives them for a business that sells (design/19 `startUp`): a rent or deposit from the market facts the Studio searched
  keeps its url and reads as a source's; anything else is assumed and says "change it if it is not right". The founder changes any of
  them on the plan page ("Change the figures") or in the chat ("my rent is £2,000": `studio.setEconomics`, tier draft); a figure they
  set reads as theirs. A figure nobody gave is never a number: it is listed as not given.
- **Worked out in code** (`studio/startup.ts` `startUp`, pure): sales grow evenly from the first month's to the settled figure; each
  month's profit is the sales times the profit per item, less rent and running costs. The cash to get through is what the first months
  lose until one does not; the cost to start is the jobs with Pantara's fee (the plan's one total, above) + the deposit + the first
  stock + that cash. It pays for itself in the first month the money made since opening covers the whole cost to start (within ten years,
  else "not earned back"); the date is the plan's weeks of work to open, then those months. The chat's `studio_plan` returns the same
  figures as `startMoney`, so it never says one of its own.
- **Shown** as "Cost to start" on the plan page, and on the project page once the plan is a project (the plan page then opens the
  project). The project reads its plan's figures (the first plan that has any) on the project's whole money, so a job posted to the
  project outside the plan is in its cost to start too.
- Tests: `studio/__tests__/start-money.test.tsx`.

### Research you can trust (Checklist 30, built 2026-12-16)

The checklist: "Use official sources first and show them. Say how sure it is. Never contradict itself. For example, it must not say
'most cafés take 12–18 months to break even' and then show its own plan making a profit in month 5."

- **Official first.** `core/official.ts` `isOfficial` reads an address as official when it is a government's (any `.gov.uk`, GOV.UK,
  ONS, HMRC, Companies House, the FSA; another country's `.gov`/`.gov.xx`, `gouv.fr`, `gc.ca`, `europa.eu`), the NHS's, or a UK
  regulator's on its own domain (FCA, ICO, Ofcom, SRA, CQC, ASA, Acas, the Bank of England). The chat's search line, the research offer
  and the cut's `startUp` all say official sources first, then trade bodies, a blog or news page only where neither has the fact. The
  sources under a reply list the official ones first, each marked "official", with "Sources · N official"; the working trail's chips
  too. On "Cost to start" a figure's link reads "official source" when it is one; the rent and running costs now show whose they are.
- **How sure.** `sureOf` reads the five figures that decide the payback (price, cost per item, sales a month once settled, rent, running
  costs): **firm** when every one is the founder's or a source's, **fair** when at least half are, **rough** below that, saying how many
  and that the rest are assumed or missing. Shown as "How sure: …" under the payback; the chat's `startMoney.howSure` says the same.
  The chat's search line asks it to say how sure it is of each figure that matters: sure, fair or a rough guess.
- **Never contradicts itself.** The cut also gives `usualPayback`: how many months a business like this usually takes to pay for itself,
  a range with its source when the facts give one (design/19); its own assumed figures must land inside it. The plan keeps it as
  `economics.usual`. `againstUsual` sets the plan's own payback beside it: within, sooner or later (a plan that never pays back is later).
  The panel says the usual range with its source or "assumed", then, when not within, why in bold: "This plan pays for itself sooner, in
  month 5, because its sales or prices are above what is usual, or its costs below. Check those figures before you rely on it." The chat
  gets `usualPayback` and `againstUsual` in `startMoney`, and `CONSISTENT_LINE` in every system prompt: a usual figure it quotes and the
  plan's own must agree, or it says plainly that they differ and why, never both as if they agreed.
- Tests: `studio/__tests__/research-trust.test.tsx` (the client's café example: 12–18 months usual, month 5 its own).

## Payment links: a member's own sales (Checklist 25, built 2026-12-15, 0150)

A new business takes money from its own customers through a payment link (`/money/links`, the Studio's `money_makePaymentLink`). The link is
a Stripe Payment Link on the company's own **selling account**, which is not the payout account above: it is opened by Pantara
(`core/ports/selling.ts`, accounts v2, `dashboard: "full"`) with `fees_collector` and `losses_collector` both `stripe` and the merchant
`card_payments` capability, so Stripe charges the member its card fees and the member carries its own refunds and chargebacks (user
2026-12-15: the payout account has Pantara collecting fees and losses, right for job money and wrong for a member's own sales). The
sale is a direct charge on that account: nothing is booked on Pantara's ledger, Pantara takes no fee and never holds the money.

- `money.openSelling` (country) opens the account once per company (`selling_accounts`, its id encrypted) and sends the member to
  Stripe's onboarding; the page asks Stripe whether card payments are on and keeps `ready_at` the first time they are.
- `money.makePaymentLink` (title, amount in minor units, GBP, EUR or USD; at least 0.50) is refused until card payments are on, then makes
  a price and a payment link on the account (idempotent on the link's id) and keeps it in `payment_links`. `money.endPaymentLink` stops it.
- Owners only (`company.money`). Off unless `RAIL_FIAT=stripe`. Checked against the Stripe sandbox 2026-12-15: a link made on a
  restricted account opens but cannot take a payment, hence the check before making one.

## Cancelling a taken job (Take-Rate §5.9, built 2026-12-09)

A taken job not yet delivered can be cancelled by its buyer (`jobs.cancel`, the poster alone) or by both sides (`jobs.cancelTogether`:
either side's press asks, `jobs.cancel_asked_by`; the other side's press cancels). The job ends `withdrawn` with `cancelled_by` `poster` or
`both` (0129) and the event `job.cancelled`; the worker cancelling stays `jobs.handBack` (§5.10, everything back).
- **Money** (`money/events.ts` → `cancelKeepFee` in `acts/settle.ts`): a funded hold under the take rate is booked as a split under
  `cancel:<hold>`: the price to the buyer's balance, the fee held on top kept, half of it to the worker's balance when the buyer cancelled
  alone. With a half for the worker the rail pays it as any split; with nothing for the worker (both cancelled) there is no payee and no
  transfer, settled at once (`no-transfer:<hold>`). `finaliseRelease` on a withdrawn job emits `hold.cancel_settled`, never `job.paid`,
  invoices the fee kept to the buyer (`INV-F-…`) and tells both sides (a buyer whose card share already went back was told once, by
  `payout.card_refund` with the fee kept said in it, and gets no second notice: tester 2026-12-12 #3); statements read "Fee kept on cancelling…" and "Half of Pantara's
  fee: … was cancelled". A hold not yet funded is cancelled (nothing was paid in, nothing kept); an old-model hold, which every USDC hold
  is (no fee on top), is refunded whole. The acts read this before they speak, so nobody is told of a fee share that is not kept.
- **The ask to cancel together** is withdrawn by the side that asked pressing again, and cleared when the job is handed on.
- **Escrow:** refused with `ESCROW_CANCEL` (DEVIATIONS 2026-12-09): the contract settles a payee share and a fee, not a fee kept from
  money going back.
- **Not yet:** flagging repeated mutual cancellations between the same two members, and a line on the poster's public record; the job's
  history says "Cancelled after it was taken".
- Tests: `jobs/__tests__/cancel.test.ts`.

## The payer's identity check (Take-Rate §8, built 2026-12-09)

"One verified identity per person before money moves": the person who pays a hold in has passed the identity check (a `person`
`identity_checks` row, not lapsed), as the person taking work must (`job.accept`). `payerChecked` (`core/trust.ts`) refuses with
`NEED_IDENTITY` (code `identity`): `money.fundHold` before any payment page or transfer details; `money.escrowTerms` before new terms (a
deposit already on chain is recorded whoever presses); and posting a job whose money is paid in at posting (held from posting, or a
competition's prize), so nothing goes live that its poster cannot fund. "I have sent it" (`money.markSent`) is not gated: the details are
already out and the press only records a claim. Money arriving by a webhook or an operator's receipt is not gated either. Money's funding
cards say the reason before the press (`payerGate`); the job's work panel says it on the press. Plan purchases (`premium.subscribe`, the
investor plans) are not gated on purpose: they pay Pantara, not another member, so the introduction §8 protects is not at stake.
Tests: `money/__tests__/payer-identity.test.ts`, `escrow.test.ts` (the identity case).

**Who checks, and once (Checklist 16-17, 2026-12-14).** Stripe, through the account Pantara already has; each person once, before money moves.
- *Taking work:* Stripe checks who the payee is when they sign up to get paid (Connect). When the account becomes payable
  (`payout_destination.ready`), `verification.connectChecked` records a passed person check for whoever opened it (the actor on
  `payout_destination.added`), closes a person check they had started, and tells them. Migration 0144 does the same for accounts already
  payable. Nobody is checked twice: someone who passed already gets nothing new.
- *Paying for work:* the person check before the first payment (`payerChecked`, above), by Stripe Identity when `IDENTITY_ADAPTER=stripe`.
  Once passed it does not lapse, so it is asked once.
- *Capital:* founders raising and investors applying need the person check on the account first (`verification.recordResult`); their
  investor or raiser status (accreditation, financials) is a separate review of documents Stripe does not read.
- *Society owners who charge:* paid membership is not built yet; when it is, the owner is paid through the same Connect sign-up.
- *A person at Pantara steps in only when Stripe cannot decide:* Stripe's `requires_input` with an `*_unverified_other` reason sets
  `needs_review` and keeps the check open; the member is told a person is looking. A clear failure (an expired document, a face that
  does not match, consent declined) fails as before and the member can try again. `pendingChecks` (Operations → Checks) lists a Stripe
  check only when it needs review, with the session to open in Stripe; `verification.recordResult` refuses a Stripe check Stripe is
  still deciding (code `with-stripe`). A person check never asks for uploads when Stripe runs it.
Tests: `verification/__tests__/identity-by-stripe.test.ts`, `stripe-identity.test.ts`.
