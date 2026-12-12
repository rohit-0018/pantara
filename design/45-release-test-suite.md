# 45 · Release test suite (live site, by hand or by script)

The cases to run on the live site after a large change, before telling the client a flow is ready. Each case has an id, steps and what must
happen. Results go in the QA sheet of that round, not here; this file keeps the cases and what the last round found.

First round: 2026-12-11 on pantara.onrender.com (main 4e4cb7b8 to fe39a470, Stripe in test mode), after PRs #69–#74. Results and 22 issues:
https://claude.ai/artifact/BWpZAjipDKeMuz2ZFW9gjG. Status in the last column: PASS, PASS* (passes, with an issue in the sheet), BLOCKED,
N/T (cannot be tested on live with the test accounts), NEW (not run yet).

## Before a round

- Accounts: poster `poster@pantara.test` (Harbor Mint Labs, pays), builder `builder@pantara.test` (Kestrel Audits, delivers, is paid),
  operator `dev-ops@example.test` (/ops), `dev-solo@example.test` and `dev-new@example.test` (other companies, an unconfirmed account).
  Passwords are in the team's password store, never in this repo. All of them are on House and have passed the identity check.
- Stripe test mode only (`sk_test_` key, `APP_ENV=staging`). Cards: `4242 4242 4242 4242` pays, `4000 0000 0000 0002` is declined,
  `4000 0000 0000 0259` pays and then raises a chargeback, `4000 0025 0000 3155` asks for 3-D Secure, `4000 0000 0000 9995` has no funds.
  Any future expiry and any CVC.
- Stripe's account form, test values: "Use test phone number" (a human check follows, so a person does this step), code `000000`,
  date of birth 01/01/1901, address line 1 `address_full_match`, postcode `WC2N 5DU`, sort code `108800`, account `00012345`.
- Post every test job "Members only" and offered to one company (`kestrel-audits`), with "QA" in the title, so nothing reaches the open market.
- Watch the server log while testing; a 502 or a page that does not load is a finding.

## 1 · Card payments (PR #73, #74)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| PAY-01 | Fee on the price | Post a job: type 1, 10, 41.67, 100, 10,000, 20,000, 1,000,000 GBP; 250 EUR; 500 USD | "Worker receives X · you pay Y": 12% to 10,000, 6% above, at least 5, at most 50,000 | PASS |
| PAY-02 | Held from posting | Post £100, held from posting | "Not funded yet · £112 to pay in" | PASS |
| PAY-03 | Pay by card opens Stripe | Money → "Fund it · pay by card" | Stripe Checkout in sandbox for £112, job code on it | PASS |
| PAY-04 | Buyer's own currency | Open checkout from outside the UK | Local currency offered with a switch to the job's; the hold settles in the job's currency | PASS |
| PAY-05 | Paid → held | Pay with 4242 | Back on Pantara; "£112 held · Card · with the provider" | PASS |
| PAY-06 | Declined | Pay with …0002 | Stripe refuses; job stays "Not funded yet" | PASS |
| PAY-07 | Held when taken | Post "Held when taken"; builder accepts; poster pays | Poster asked to pay £112 after acceptance; then held | PASS |
| PAY-08 | Paid outside | Post "Paid outside Pantara"; builder accepts | No hold; fee invoice INV-F to the poster, due in 14 days | PASS |
| PAY-09 | Payer identity check | Fund as a person without an identity check | Refused before any payment page | N/T |
| PAY-10 | Release, worker has no Stripe account | Both confirm a card job | Worker told once "Set up Stripe to receive £X"; money waits; job says it waits on the worker | PASS* |
| PAY-11 | Get paid by Stripe | Builder: Money → Payouts → country → Set up Stripe → Stripe's form | Returns to Pantara; "Stripe pays you" | PASS* |
| PAY-12 | Waiting money goes by itself | After PAY-11 | Each waiting release reaches the worker's Stripe account; fee kept; "Ready to pay out" unchanged (no second payout) | PASS |
| PAY-13 | Deliver with a link and a file | Builder fills link, file and note, then Declare done | Both sides see the link and "Open the file" | PASS |
| PAY-14 | Who can open the file | Open /f/<id> as poster, builder, another company, signed out | 200, 200, 404, sign in | PASS |
| PAY-15 | Buyer cancels alone | Poster: Cancel the job, reason, Yes | Price back to the card; fee kept; half of it to the worker | PASS* |
| PAY-16 | Worker hands back | Builder: Hand it back, reason | Whole amount, fee included, back to the card | PASS |
| PAY-17 | Dispute freezes | Poster: It is not what I asked for → Dispute | "Frozen · Waits on an operator" | PASS |
| PAY-18 | Operator split | /ops/money → Split 60, reason | £60 to the worker, £7.20 fee, £44.80 back to the card, each once | PASS |
| PAY-19 | Chargeback | Pay with …0259 | Matched to its job by the payment; hold closed "Returned"; job off the market (#76) | PASS |
| PAY-20 | Cancel together | Builder asks; poster agrees | Price back to the card; whole fee kept; £0 to the worker | PASS* |
| PAY-21 | Operator refund | Dispute → Refund | Whole amount back to the card | PASS |
| PAY-22 | Job in EUR or USD | Post €100, pay by card, release | Held in euros; if it settled in another currency, the operator is told why it waits | PASS* |
| PAY-23 | 3-D Secure | Pay with …3155 and complete the challenge | Held after the challenge; nothing held if it is cancelled | NEW |
| PAY-24 | No funds | Pay with …9995 | Refused; job unfunded; trying again works | NEW |
| PAY-25 | Back to the payment page | Start paying, close the tab, press "Back to the payment page" | Same checkout, no second charge | NEW |
| PAY-26 | Double webhook | Resend `checkout.session.completed` from the Stripe dashboard | One "held", no second ledger entry | NEW |
| PAY-27 | Payout to a Stripe account refused | Builder: Pay out to the Stripe destination | Refused: Stripe pays it at release | NEW |
| PAY-28 | Only the owner sets up Stripe | A member or viewer opens Money → Payouts | No Set up Stripe; the act refuses | NEW |
| PAY-29 | Another country | Set up Stripe with Germany after the UK | Old account set aside; new one opened | NEW |
| PAY-30 | Chargeback after release | Release a …0259 payment, then let its dispute land | Worker's balance owes it ("You owe £X"); payouts wait | NEW |
| PAY-31 | Released wording | Read a released card job as both sides | "Released · £X to <company>'s Stripe account"; never "paid out" | PASS |
| PAY-32 | Competition prize by card | Post a competition, pay its prize, pick a winner | Prize held; winner paid by Stripe | NEW |
| PAY-33 | Owed fee overdue | Leave an INV-F unpaid past its due date | Posting refused with the invoice named | NEW |

## 2 · Privacy and safety (PR #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| SAFE-01 | Another company's project | Open a project as another company | 404, no project data in the page | PASS |
| SAFE-02 | A person with no company | Sign up, no company, open a project | Refused (B12) | N/T |
| SAFE-03 | Project data through Studio pages | /studio, /studio/insights, /studio/analytics, /seo, /seo/ai with `?project=` | "not one of yours to read" | PASS |
| SAFE-04 | Operator finds anyone | /ops/people, by email and by name | Found, with company | PASS |
| SAFE-05 | Suspend with a reason | Empty, short and over-long reasons; then a real one | Reason required; signed out; sign-in says why; audit row | PASS* |
| SAFE-06 | Restore with a reason | Restore; restore someone not suspended | Restored; "is not suspended" | PASS |
| SAFE-07 | Operator pages closed | /ops/people as a member | 404 | PASS |
| SAFE-08 | Unconfirmed account | Rename; reach Close account | Allowed | PASS |

## 3 · Studio (PR #69, #72, #76)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| STU-01 | Offer and plan agree | "A logo and a website for my bookkeeping service" | No offer then refusal; the plan keeps what was offered | PASS* |
| STU-02 | Project chat remembers | Agree colours, open the project, ask for them | Same colours; nothing from another project | PASS |
| STU-03 | No answer, no credit | An empty answer | Says so; no credit taken | N/T |
| STU-04 | Review every job before posting | Run the project → confirm sheet | Every job's title, handover, checks, due and price editable; Esc closes | PASS |
| STU-05 | When money is held | Confirm sheet | Three choices, each with its sentence | PASS |
| STU-06 | Studio address with a project code | /studio?project=P-… | Opens that project's chat or says it is not there | NEW |

## 4 · Projects (PR #70, #71, #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| PRJ-01 | Activity | Project page → Activity → Older; as another company | Newest first, who and when, 20 a page; others refused | PASS |
| PRJ-02 | Legal review job | Cut a plan with a policy Pantara AI drafts | "Legal review of terms and privacy", waiting on the draft; none when the policy goes to the market | PASS* |
| PRJ-03 | Company set-up | "I have no company yet" | Set-up in Other work, no licence line; licensed jobs say which licence | PASS |

## 5 · Website checks (PR #70, #71)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| SEO-01 | Twelve checks | Check example.com | https with certificate days, and speed | PASS |
| SEO-02 | Plain http | http://info.cern.ch | https fails, with why | PASS |
| SEO-03 | Bad certificate | expired.badssl.com | Not scored; says the certificate | PASS* |
| SEO-04 | Slow page | httpbin.org/delay/3 | Speed fails | PASS |
| SEO-05 | Bot protection | g2.com | Blocked, no score, no credits | PASS |
| SEO-06 | Old scans | A scan from before #70 | Reads as before | PASS |
| SEO-07 | Weekly check | On, a 4th site, an unchecked site, off | Next date; three at most; unchecked refused; off works | PASS |
| SEO-08 | Not on House | Another plan | Refused with the plan | N/T |
| SEO-09 | Told on a change | A weekly run | Notice only when a check breaks, comes right or the site cannot be read | N/T |

## 6 · Jobs and companies (PR #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| JOB-01 | Compare companies | Shortlist 1 to 5 and compare | Two to four side by side; readable at 390 | PASS* |
| JOB-02 | Plans signed out | Open Plans signed out | Readable | PASS* |
| JOB-03 | Wording | Released job; plan weeks | "Released … Pantara balance" or "Stripe account"; "2 wk rough, 3 wk without Pantara AI" | PASS |
| JOB-04 | Two addresses | /support, /ops/disputes | Both load | PASS |
| JOB-05 | Phone width | Main pages at 390 px | No sideways scroll | PASS |

## Clean-up after a round

Withdraw the open test jobs, void owed fee invoices on the test accounts (/ops/money § Owed to Pantara) so posting is not blocked
14 days later, leave every suspended test account restored, and delete saved sign-in cookies.

## Fixed after the first round (branch fix/live-qa-2026-12-11)

| Issue (sheet #) | Fix | Test |
|---|---|---|
| 1 Card release waiting for the worker's Stripe account said "an operator confirms it" | Holds carry `needs_account`; job page, road, My Work and Money say it waits for the worker to set up Stripe | `money/__tests__/stripe-waits.test.tsx` |
| 2 Such releases looked ordinary on /ops/money | Marked "Waiting for X to set up Stripe"; the manual confirm sits under "Send it by hand instead" with a warning | same |
| 3 Buyer not told their card refund went back | `paidByStripe` tells the payer once, `payout.card_refund` | same |
| 4 Card refunds under "Payouts asked for" | Own heading, "Refunds to your card" | same |
| 7 /studio?project=<code> did not load | `projectScope` takes a code too, still within the viewer's company | `agent/__tests__/project-by-code.test.ts` |
| 8 Legal review added when the policy went to the Market | `withPolicyReview` needs the policy row's Pantara AI marking | `core/engine/__tests__/policy-review.test.ts` |
| 9 Offered pieces counted as made | Only a done AI work row is "made"; offered ones are still cut as jobs | `agent/__tests__/offered-pieces.test.ts` |
| 10 Company set-up offered again | Matcher covers registration, incorporation, Companies House | `projects/__tests__/standard-pieces.test.tsx` |
| 11 Due dates ran backwards | `chainDues`: a row is due its own weeks after the latest row it waits on | `projects/__tests__/chain-dues.test.ts` |
| 13 Expired certificate read as "could not be reached" | Certificate error codes, also on the error's cause, map to the certificate message | `seo/__tests__/seo.test.ts` |
| Tester 2026-12-12: expired.badssl.com still failed the whole scan | The website check reads the page without trusting it once the certificate is the fault; `https` fails naming it (expired, self-signed, another address, untrusted) and the rest is checked; `speed` says server response (first byte), not page load | `seo/__tests__/reach.test.ts`, `seo/__tests__/seo.test.ts` |
| 14 /plans 404 | Permanent redirect to /premium | config |
| 15 Compare: 5th company dropped, labels lost on a phone | Says who was left out; label column sticky | `directory/__tests__/compare.test.ts` |
| 16 Suspended mid-session, no reason; audit row ambiguous | Sign-in page shows the reason to the cookie's holder; audit says Suspended or Restored | `admin/__tests__/people.test.ts` |
| 17 "Kestrel Audits's" | One `possessive` helper in money and job wording | stripe-waits |
| 18 "Checked before" offered failed checks | Finished, scored checks only | `seo/__tests__/seo.test.ts` |
| 19 HMRC AML registration asked for an FCA licence | A firm's own HMRC AML registration goes to Other work; FCA work stays in Compliance | `core/engine/__tests__/company-set-up.test.ts` |
| 20 "Stripe still needs something" while Stripe was checking | Money → Payouts asks Stripe again (once a minute at most); pending reads "Stripe is checking your details" | stripe-waits |
| 21 Currency refusal not shown to the operator | `hold.needs_operator` keeps Stripe's reason; /ops/money shows it | stripe-waits |
| 22 "Received · worker" for £0 | A zero share reads as returned to the poster | stripe-waits |
| 23 A member who only posts was sent back to onboarding question 4 ("Nothing to set here") on every page | Question 4 counts as answered when the answers before it leave nothing to set there | `accounts/__tests__/onboarding.test.ts` |

Not fixed here:
- 5: reproduced on live 2026-12-11, every time: posting with "Held when taken" or "Paid outside Pantara" posts the job (J-DSAAAP4) but
  the page never navigates and logs no error; "Held from posting" goes to the job (J-DSAAAP5). The act returns `/jobs/<code>` for every
  hold, so the cause is on the client (ActForm's push followed at once by refresh is the suspect). Not changed blind: ActForm is every form.
- 6: QA jobs count as settled prices: a job both sides confirmed is a settlement; mark or remove the QA jobs instead.
- 12: the 502s matched the deploys of #63/#55 and #74. render.yaml has a health check and no disk (zero-downtime), so check the live
  service's settings in the Render dashboard (a disk attached, or no health check path) against render.yaml.
