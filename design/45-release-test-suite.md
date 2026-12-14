# 45 · Release test suite (live site, by hand or by script)

The cases to run on the live site after a large change, before telling the client a flow is ready. Each case has an id, steps and what must
happen. Results go in the QA sheet of that round, not here; this file keeps the cases and what the last round found.

First round: 2026-12-11 on pantara.onrender.com (main 4e4cb7b8 to fe39a470, Stripe in test mode), after PRs #69–#74. Results and 22 issues:
https://claude.ai/artifact/BWpZAjipDKeMuz2ZFW9gjG. Status in the last column: PASS, PASS* (passes, with an issue in the sheet), BLOCKED,
N/T (cannot be tested on live with the test accounts), NEW (not run yet).

Second round: 2026-12-12 on main 980680c8, after PRs #74–#81 (project job routes, monitoring, the score note, the venture brief filled
from the project, Insights findings, the card wording of #76, the tester's points of #80, the project page 500 of #81) and a retest of
the first round's fixes. Results: tab "12 Dec tests" of the same sheet; ids there are the ids here.

Final run: 2026-12-12 18:10–19:25 IST on main 1d7524f8, after #89 deployed. It covered 101 of this file's 139 cases: 88 PASS, 5 PASS*,
1 FAIL (502s during two deploys), 1 BLOCKED (MON-07: every company is on House while testing is open) and 6 N/T (INS-10 and five Stripe
failure paths, covered by unit tests). The other 38 keep the result of their last run, and 7 of them were never run (NEW). Whole table:
114 PASS, 6 PASS*, 1 FAIL, 1 BLOCKED, 10 N/T, 7 NEW. Sheet issues 29–43 all hold on live; the morning round is column K of the tab.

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
| PAY-10 | Release, worker has no Stripe account | Both confirm a card job | Worker told once "Set up Stripe to receive £X"; money waits; job says it waits on the worker | PASS |
| PAY-11 | Get paid by Stripe | Builder: Money → Payouts → country → Set up Stripe → Stripe's form | Returns to Pantara; "Stripe pays you" | PASS* |
| PAY-12 | Waiting money goes by itself | After PAY-11 | Each waiting release reaches the worker's Stripe account; fee kept; "Ready to pay out" unchanged (no second payout) | PASS |
| PAY-13 | Deliver with a link and a file | Builder fills link, file and note, then Declare done | Both sides see the link and "Open the file" | PASS |
| PAY-14 | Who can open the file | Open /f/<id> as poster, builder, another company, signed out | 200, 200, 404, sign in | PASS |
| PAY-15 | Buyer cancels alone | Poster: Cancel the job, reason, Yes | Price back to the card; fee kept; half of it to the worker | PASS* |
| PAY-16 | Worker hands back | Builder: Hand it back, reason | Whole amount, fee included, back to the card | PASS |
| PAY-17 | Dispute freezes | Poster: It is not what I asked for → Dispute | "Frozen · Waits on an operator" | PASS |
| PAY-18 | Operator split | /ops/money → Split 60, reason | £60 to the worker, £7.20 fee, £44.80 back to the card, each once | PASS |
| PAY-19 | Chargeback | Pay with …0259 | Matched to its job by the payment; hold closed "Returned"; job off the market (#76) | PASS* |
| PAY-20 | Cancel together | Builder asks; poster agrees | Price back to the card; whole fee kept; £0 to the worker | PASS |
| PAY-21 | Operator refund | Dispute → Refund | Whole amount back to the card | PASS |
| PAY-22 | Job in EUR or USD | Post €100, pay by card, release | Held in euros; if it settled in another currency, the operator is told why it waits | PASS |
| PAY-23 | 3-D Secure | Pay with …3155 and complete the challenge | Held after the challenge; nothing held if it is cancelled | PASS |
| PAY-24 | No funds | Pay with …9995 | Refused; job unfunded; trying again works | PASS |
| PAY-25 | Back to the payment page | Start paying, close the tab, press "Back to the payment page" | Same checkout, no second charge | NEW |
| PAY-26 | Double webhook | Resend `checkout.session.completed` from the Stripe dashboard | One "held", no second ledger entry | NEW |
| PAY-27 | Payout to a Stripe account refused | Builder: Pay out to the Stripe destination | Refused: Stripe pays it at release | NEW |
| PAY-28 | Only the owner sets up Stripe | A member or viewer opens Money → Payouts | No Set up Stripe; the act refuses | NEW |
| PAY-29 | Another country | Set up Stripe with Germany after the UK | Old account set aside; new one opened | NEW |
| PAY-30 | Chargeback after release | Release a …0259 payment, then let its dispute land | Worker's balance owes it ("You owe £X"); payouts wait | PASS |
| PAY-31 | Released wording | Read a released card job as both sides | "Released · £X to <company>'s Stripe account"; never "paid out" | PASS |
| PAY-32 | Competition prize by card | Post a competition, pay its prize, pick a winner | Prize held; winner paid by Stripe | NEW |
| PAY-33 | Owed fee overdue | Leave an INV-F unpaid past its due date | Posting refused with the invoice named | NEW |
| PAY-34 | Not paid in yet | Post held from posting, do not pay; read the Market card and the job | "Not paid in yet", never "Prepaid" (#76) | PASS |
| PAY-35 | Prepaid | Pay that job by card | "Prepaid, held from posting" | PASS |
| PAY-36 | Take a job not paid in | Builder takes a held-from-posting job before it is paid | Never starts as paid | PASS |
| PAY-37 | Operator list, payee without Stripe | /ops/money after PAY-10 | "Waiting for X to set up Stripe"; the manual confirm under "Send it by hand instead", with a warning | PASS |
| PAY-38 | Refunds are refunds | Poster: Money → Payouts after PAY-15 | Under "Refunds to your card", not "Payouts asked for" | PASS |
| PAY-39 | Release, Stripe ready | Both confirm a card job whose payee's Stripe is ready; read at once | Says Stripe is sending it; never "waits on an operator" | PASS |
| PAY-40 | Split refunded once | Split a card job whose payee has no Stripe; the payee sets it up later | The buyer's share is refunded once (#74) | PASS |
| PAY-41 | Posting form goes to the job | Post with "Held when taken" and "Paid outside Pantara" | The page opens the job (sheet issue 5) | PASS |
| PAY-42 | € card job settled in £ | €100 job, pay by card in €, both confirm, read at once | "Waits for an operator" with Stripe's currency reason from the first read, never "Stripe is sending it" | PASS |
| PAY-43 | Stripe refuses a transfer | A Stripe 400/402 on a release or refund | Waits for an operator with Stripe's words; a 401/403/404, timeout or 5xx is retried, never handed over | N/T |
| PAY-44 | Unsent after an hour | A Stripe release still unsent an hour after release | The operator's on the job, Money and /ops/money, and stays so; automation never posts it again | N/T |
| PAY-45 | Stripe already sent it | A transfer or refund Stripe made but Pantara never heard of | The job, reconcile or the hand record finds it and records Stripe's reference; nothing sent by hand | N/T |
| PAY-46 | No hand path while Stripe sends | /ops/money on a release or refund Stripe is sending; a crafted record request | No hand form; the act refuses "Stripe is still sending it" / "right now" | PASS |
| PAY-47 | Unpaid checkout | A checkout completed with payment_status unpaid | Never held; held only when the payment succeeds | N/T |
| PAY-48 | Dispute with nothing paid in, Money | Held when taken, delivered, disputed, nothing paid | Not under "You owe" or "Needs your payment" | PASS |
| PAY-49 | Stripe sent it to an account since removed | Stripe already sent the payee's share; the payee removed its Stripe account; an operator records by hand | Refused: Stripe already sent it, send nothing by hand | N/T |

## 2 · Privacy and safety (PR #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| SAFE-01 | Another company's project | Open a project as another company | 404, no project data in the page | PASS |
| SAFE-02 | A person with no company | Sign up, no company, open a project | Refused (B12) | N/T |
| SAFE-03 | Project data through Studio pages | /studio, /studio/insights, /studio/analytics, /seo, /seo/ai with `?project=` | "not one of yours to read" | PASS |
| SAFE-04 | Operator finds anyone | /ops/people, by email and by name | Found, with company | PASS |
| SAFE-05 | Suspend with a reason | Empty, short and over-long reasons; then a real one | Reason required; signed out; sign-in says why; audit row | PASS |
| SAFE-06 | Restore with a reason | Restore; restore someone not suspended | Restored; "is not suspended" | PASS |
| SAFE-07 | Operator pages closed | /ops/people as a member | 404 | PASS |
| SAFE-08 | Unconfirmed account | Rename; reach Close account | Allowed | PASS |

## 3 · Studio (PR #69, #72, #76)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| STU-01 | Offer and plan agree | "A logo and a website for my bookkeeping service" | No offer then refusal; the plan keeps what was offered | PASS |
| STU-02 | Project chat remembers | Agree colours, open the project, ask for them | Same colours; nothing from another project | PASS |
| STU-03 | No answer, no credit | Ask what the record cannot answer | "I can't answer…"; no credit taken, also after a lookup (#80) | PASS |
| STU-04 | Review every job before posting | Run the project → confirm sheet | Every job's title, handover, checks, due and price editable; Esc closes | PASS |
| STU-05 | When money is held | Confirm sheet | Three choices, each with its sentence | PASS |
| STU-06 | Studio address with a project code | /studio?project=P-… | Opens that project's chat or says it is not there | PASS |
| STU-07 | Logo colours in a project chat | Ask for logo colours | Every colour shown whole (#76) | PASS |
| STU-08 | Assistant counts every job | Ask how many jobs were posted | Every job posted, not only ongoing ones (#76) | PASS |
| STU-09 | An answer takes a credit | Ask what the record answers | Answered; 1 credit | PASS |

## 4 · Projects (PR #70, #71, #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| PRJ-01 | Activity | Project page → Activity → Older; as another company | Newest first, who and when, 20 a page; others refused | PASS |
| PRJ-02 | Legal check-and-sign job | Cut a plan with a legal document Pantara AI drafts (terms, privacy notice, engagement letter, a contract) | "Check and sign the legal documents", waiting on the draft; none when the policy goes to the market | PASS |
| PRJ-03 | Company set-up | "I have no company yet" | Set-up in Other work, no licence line; licensed jobs say which licence | PASS |
| PRJ-04 | Who gets it | Project → Run → confirm sheet | Each job: Anyone on the Market, One company, a society the company is in (#78) | PASS |
| PRJ-05 | One company | One company → @handle → post | Offered only to them, they are told; not on the Market | PASS |
| PRJ-06 | A society | Only a society → post | Only that society's members see it | PASS |
| PRJ-07 | Mixed routes | Market, one company and a society in one post | Each lands where chosen; the sheet says which go to the Market | PASS |
| PRJ-08 | Empty handle | One company, no handle | Post disabled; "Write the company's handle, or send the job to the Market." | PASS |
| PRJ-09 | Unknown handle | One company → a handle nobody has | "No company answers to …"; nothing posted or edited, no credit | PASS |
| PRJ-10 | Own handle | One company → the poster's own | "That is your own company…"; nothing posted | PASS |
| PRJ-11 | Handle spelling | With and without @, other case, spaces | Reaches the company, or a clear refusal; never another company | PASS |
| PRJ-12 | Routed job, other company | Another company opens the job and the Market | Not listed; cannot take it | PASS |
| PRJ-13 | Confirm sheet on a phone | Who gets it at 390 px | No sideways scroll | PASS |
| PRJ-14 | Project pages load | Every project of several owners, as owner, manager, viewer | 200, never "This page did not load" (#81) | PASS |
| PRJ-15 | Every business needs these | A plan with and without a set-up job | Set-up offered only without one, seen by type, title or scope (#80) | PASS |
| PRJ-16 | One job count | Projects list, project page, Insights | Same count; the card says "jobs posted" (#80) | PASS* |
| PRJ-17 | Due dates forward | Cut a plan with chained jobs | A job is due after every job it waits on | PASS |
| PRJ-18 | Plan currency | Member in £: candle shop, no company yet, cut | Prices in £, a country that uses £ | PASS |
| PRJ-19 | HMRC AML registration | Cut a bookkeeping plan | The firm's own registration in Other work, no FCA licence | PASS* |
| PRJ-20 | Refused, then edited and posted again | Own handle → refused; edit a title in the same sheet → Post | Posts or says the real refusal; never "This plan changed since it was read" | PASS |

## 5 · Website checks (PR #70, #71)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| SEO-01 | Twelve checks | Check example.com | https with certificate days, and speed | PASS |
| SEO-02 | Plain http | http://info.cern.ch | https fails, with why | PASS |
| SEO-03 | Bad certificate | expired.badssl.com | Not scored; says the certificate | PASS |
| SEO-04 | Slow page | httpbin.org/delay/3 | Speed fails | PASS |
| SEO-05 | Bot protection | g2.com | Blocked, no score, no credits | PASS |
| SEO-06 | Old scans | A scan from before #70 | Reads as before | PASS |
| SEO-07 | Weekly check | On, a 4th site, an unchecked site, off | Next date; three at most; unchecked refused; off works | PASS |
| SEO-08 | Not on House | Another plan | Refused with the plan | N/T |
| SEO-09 | Told on a change | A weekly run | Notice only when a check breaks, comes right or the site cannot be read | N/T |
| SEO-10 | Self-signed certificate | self-signed.badssl.com | Scanned to the end; https names self-signed (#80) | PASS |
| SEO-11 | Certificate for another address | wrong.host.badssl.com | https names the other address | PASS |
| SEO-12 | Untrusted certificate | untrusted-root.badssl.com | https names untrusted | PASS |
| SEO-13 | Checked before | /seo/site after a blocked and a failed check | Finished, scored checks only | PASS |

## 6 · Jobs and companies (PR #72)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| JOB-01 | Compare companies | Shortlist 1 to 5 and compare | Two to four side by side; readable at 390 | PASS |
| JOB-02 | Plans signed out | Open Plans signed out | Readable | PASS |
| JOB-03 | Wording | Released job; plan weeks | "Released … Pantara balance" or "Stripe account"; "2 wk rough, 3 wk without Pantara AI" | PASS |
| JOB-04 | Two addresses | /support, /ops/disputes | Both load | PASS |
| JOB-05 | Phone width | Main pages at 390 px | No sideways scroll | PASS |
| JOB-06 | Compare on a phone | Compare 3–4 at 390 px | Companies under each line, no sideways scroll (#80) | PASS |
| JOB-07 | Compare one | Compare one company | "Pick two or more." | PASS |
| JOB-08 | Minimum fee | Plans → "Is there a fee on work?" | A small job pays 5 at least (#80) | PASS |
| JOB-09 | Move to Free with open access | Owner moves the company to Free | Refused with why; stays House | PASS |
| JOB-10 | Onboarding question 4 | New company → 1–3 → Next on 4 → /seo | Not sent back to /start | PASS |
| JOB-11 | No 502 | Every page load of the round | No 502 (sheet issue 12) | FAIL |

## 7 · Project monitoring (PR #78)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| MON-01 | Monitoring section | A project whose brief names a website | Website and AI answers rows, each with its next date or Off | PASS |
| MON-02 | Weekly website check | "Check <host> every week", then Stop | Next date; Off; the same on /seo/site | PASS |
| MON-03 | Site never checked | A website with no finished check | "Check it once first", no switch | PASS |
| MON-04 | No website | A brief with no website | "No website address under Edit details, References" | PASS |
| MON-05 | Weekly AI answers | No brand, no questions, questions; on; Stop | Set it up / Add questions / next date and credits a week at most / Off | PASS |
| MON-06 | A fourth weekly site | Three on, a fourth from a project | Refused with the limit | PASS |
| MON-07 | Not on House | A company on another plan | Part of House, "See House"; no switches | BLOCKED |

## 8 · Venture brief (PR #75)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| VB-01 | Fill button | Owner opens the brief | "Fill in from this project · 5 credits"; pieces not read yet | PASS |
| VB-02 | Fill | Press it | Suggestions with why; 5 credits; the brief unchanged until a yes | PASS |
| VB-03 | Accept, dismiss | One of each, then fill again | Accepted in the brief; the dismissed one not suggested again | PASS |
| VB-04 | Nothing new | Fill again at once | "…nothing the brief does not already say. No credit was taken." | PASS* |
| VB-05 | Empty project | Fill a project with nothing in it | "This project has nothing to read yet"; no credit | PASS |
| VB-06 | Who may fill | Manager, viewer, another company | Only who may post | PASS |
| VB-07 | Invited company | Invite a company; it opens the project before joining | "About <project>" with the shared sections; decisions only if shared | PASS |
| VB-08 | Shared live | Share decisions; edit a section | The invited company sees both at once | PASS |
| VB-09 | Not invited | Another company; one that left | No brief | PASS |

## 9 · Insights findings (PR #75)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| INS-01 | Findings first | /studio/insights for a project with live jobs | Fixes before watches; each line links to its fix | PASS |
| INS-02 | Not paid in | A held-from-posting job not paid | "N jobs not paid in yet", amount, link to Money | PASS |
| INS-03 | Waiting on a tick | A delivered job | "N jobs delivered, waiting on your tick" | PASS |
| INS-04 | In dispute | A disputed job | "N jobs in dispute", frozen amount | PASS |
| INS-05 | No price | Plan rows to post without a price | "N jobs without a price" | PASS |
| INS-06 | Above typical | A posted job priced far above settled work; a plan row above its suggestion | Findings "N posted jobs priced above typical"; What matters now "N jobs still to post priced above the suggested price" | PASS |
| INS-07 | One supplier | 3+ taken jobs, 60%+ with one company | "<Company> has most of the work"; else "Spread across suppliers" | PASS |
| INS-08 | Other findings | Late job, failed piece, brief changes waiting, open business check, failing site check | Each its own line with a link | PASS |
| INS-09 | Two currencies | £ and € jobs not paid in | "£X + €Y", never one total | PASS |
| INS-10 | Plan emptied | Take every row out of a plan | Insights loads | N/T |
| INS-11 | Another company | `/studio/insights?project=` of another company | "not one of yours to read" | PASS |

## 10 · Trust score (PR #78)

| ID | What | Steps | Must happen | Last |
|---|---|---|---|---|
| TRU-01 | Score waits on the poster | An unverified company's job, both confirm | Builder: "It counts in your score once <poster> is verified." on confirming, in the notice, on the job | PASS |
| TRU-02 | Verified poster | A verified company's job, both confirm | No such line | PASS |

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

## Found in the second round (2026-12-12, sheet issues 29–43)

The first round's fixes hold except 9 (issue 34), 19 (issue 33) and 12 (the 502s came back for about 70 s at 06:38 UTC, a Studio cut
was lost). Open:

| Issue (sheet #) | Where | Case |
|---|---|---|
| 29 A taken, never-paid job reads "Prepaid"; so does a job withdrawn after a chargeback | `jobs/[code]/page.tsx` passes `paidIn` only while open | PAY-36, PAY-19 |
| 30 Card split: operator form says "into the payer's balance"; a live "Confirm the release" while Stripe sends it | /ops/money | PAY-18, PAY-40 |
| 31 Card refunds shown as payouts to the bank on Money; full refunds missing from "Refunds to your card" | money overview | PAY-38 |
| 32 badssl.com certificate sites fail the whole check: the site resets the non-trusting re-read and the scan does not retry | `seo/analyse.ts` `fetchSite` | SEO-03, SEO-10–12 |
| 33 "Money laundering supervision registration" still needs an FCA licence | `OWN_AML` reads the title only | PRJ-19 |
| 34 Offered logo and website dropped as "already being made"; project chat says the logo was "drawn earlier" | Studio cut and chat | STU-01, STU-07 |
| 35 Card refunds say "an operator sends it back" | job wording, operator Refund form | PAY-16, PAY-21 |
| 36 Cancel together reads "Split · £0" and "Returned £112" for £100 back | job money box | PAY-20 |
| 37 Chargeback after release: job still "Settled … Nothing more to do" | job page | PAY-30 |
| 38 For a minute after both confirm, a worker with no Stripe is "on its way to … Stripe account" | job wording | PAY-10 |
| 39 A refused post says "Your changes were saved" with no change | `PostSheet` `sheetEdits` | PRJ-10 |
| 40 Confirm sheet fields 32 px tall on a phone | `globals.css` unlayered `min-height: 32px` | PRJ-13 |
| 41 Two "priced above typical" counts on one Insights page | plan rows vs posted jobs | INS-06 |
| 42 A dispute with nothing paid in reads "not paid in yet" in Insights | `studio/findings.ts` | INS-04 |
| 43 Suspended on Home, reload lands on /welcome with no reason | member template | SAFE-05 |

## Fixed after the second round (branch test/live-qa-2026-12-12)

| Issue (sheet #) | Fix | Test |
|---|---|---|
| 29 "Prepaid" on a taken, never-paid or charged-back job | `paidInOf`: prepaid only while money was paid in and not charged back; both sides see it in every state | `money/__tests__/stripe-waits.test.tsx` |
| 30 Card split said as an operator's | Decide form says the card refund Stripe makes (`ops/decision.ts`); /ops/money offers no hand path while Stripe sends; a Stripe row unsent after an hour, or one Stripe refused, is the operator's, and automation never calls Stripe for it again | same |
| 31 Card refunds as payouts | Money activity says "Refund to the card that paid"; every card refund under "Refunds to your card" | same |
| 32 badssl.com scans failed | A reset read is asked again once; a chain to an untrusted root reads "untrusted", not "self-signed" | `seo/__tests__/reach.test.ts` |
| 33 AML registration needed an FCA licence | `OWN_AML` reads title and scope: HMRC, money laundering and registration or supervision, no FCA | `core/engine/__tests__/company-set-up.test.ts` |
| 34 Offered pieces called "being made" | The pieces line names offered pieces by title and says none of them exists, in assumed answers too | `agent/__tests__/offered-pieces.test.ts` |
| 35 Card refunds "an operator sends it" | "Stripe is returning it" on the job, the road, the Decide form and /ops/money; a refund Stripe refuses records its reason | `stripe-waits.test.tsx` |
| 36 Cancel together read as a split | "Returned, fee kept", the amount that went back | same |
| 37 Chargeback after release read "Settled" | "Charged back"; the worker is told it comes out of their balance | same |
| 38 "On its way to Stripe" with no account | Known from the payee's account when it is released. Not for a € job Stripe refuses a minute later: needs the settled currency recorded (decision pending) | same |
| 39 "Your changes were saved" with no change | A shown estimate is marked and is no change of the member's | `projects/__tests__/post-sheet.test.tsx` |
| 40 Sheet fields 32 px on a phone | `min-h-11!` on the sheet's fields (the base input height stays unlayered) | same |
| 41 Two "priced above typical" counts | The headline counts jobs still to post against the suggestion; Findings counts posted jobs | `studio/__tests__/insights-top.test.tsx`, `findings.test.tsx` |
| 42 A dispute with nothing paid in read "not paid in yet" | Counted as in dispute; only frozen money is summed | `findings.test.tsx` |
| QA F1 A refused run then an edit in the same sheet read "This plan changed" | A refused run that saved the shown dates returns the plan's new version; the sheet presses again from it | `post-sheet.test.tsx` |
| Review: Stripe money safety | The settled currency read after payment; per-payment 400/402 waits for an operator, the rest retried; unsent after an hour is the operator's for good; what Stripe already sent is found and recorded; no hand path or record while Stripe sends; unpaid checkouts never held; 20 s timeout | `money/__tests__/stripe-waits.test.tsx`, `core/__tests__/stripe-rail.test.ts` |
| 43 Suspended on Home landed on /welcome | Home sends a suspended cookie's holder to /enter, which says why | `accounts/__tests__/home-suspended.test.ts` |
| 42 (Money) A dispute with nothing paid in under "Needs your payment" | Left out of "You owe" and its totals; an operator decides it | `money/__tests__/money-page-ui.test.tsx` |

## Found in the final run (2026-12-12, sheet issues 44–50)

| Issue (sheet #) | Where | Case |
|---|---|---|
| 44 A buyer who cancels a taken card job alone reads "Split, release pending" | job money box, money road, price box | PAY-15 |
| 45 A third company saw "Prepaid" on a charged-back, withdrawn job | fixed on main by 2f0c8ab6 ("Held from posting") | PAY-19 |
| 46 An AML registration through a professional body, no "HMRC", still asks for an FCA licence | `OWN_AML` in `core/engine/cut.ts` | PRJ-19 |
| 47 The Insights header counts withdrawn jobs as posted | Insights figures | PRJ-16 |
| 48 A brief refill found one more suggestion each time and took credits | reworded repeats free on main by 85541627 | VB-04 |
| 49 A budget the brief gives in rupees is read as pounds | plan budget, Money checks | INS-05 |
| 50 The assistant's panel says "Read 127 jobs" while the answer counts 232 | assistant tool line | STU-08 |
