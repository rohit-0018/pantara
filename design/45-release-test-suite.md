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

## 11 · Round of 15 Dec (live main b752247e, PRs #114–#127)

Approved 2026-12-15 by the QA architect (round 2 GO). 91 cases; 5–15 bricks is an aim and 25 the ceiling (design/19), so a count alone is not a FAIL. Results go in the sheet tab of this round.

v2 of TESTPLAN-main-b752247e-DRAFT.md, which is kept as it was. The architect's verdict was GO with changes (ARCHITECT-REVIEW.md). All 12 required changes are applied; see "Changes from review" at the end.

Live: https://pantara.onrender.com on main b752247e, Stripe test mode. Logins (passwords in Keychain `pantara-test-accounts`, never written anywhere):
- **buyer** `poster@pantara.test`: Harbor Mint Labs, owner, House.
- **worker** `builder@pantara.test`: Kestrel Audits, Stripe payable.
- **operator** `dev-ops@example.test`.
- Other live accounts, **all on House**:
  - `dev-owner@example.test`: Dev Co owner.
  - `dev-viewer@example.test`: Dev Co viewer.
  - `dev-manager@example.test`: Dev Co manager.
  - `dev-solo@example.test`: third company.
  - `dev-new@example.test`: New Co, email unconfirmed, not used.
  - `dev-multi@example.test`: Two Hats Studio.

**No live account is on Free.** Every Free case (S-02, RU-04e, TR-06) needs the operator to switch **Two Hats Studio** (dev-multi) to Free for the run, and back to House at the end. Record both switches in the evidence. If the operator cannot switch plans, those 3 cases are **BLOCKED**. Never switch Harbor Mint, Kestrel or Dev Co.

A case that needs a login the harness lacks is **BLOCKED**, not failed. Never let the buyer stand in for a manager or a viewer.

What merged since 48a19436:

| PR | What | Migration | Code paths |
|---|---|---|---|
| #114 | A "You" brick is never priced; the Studio board says "Never posted" | – | `studio/acts/plan.ts` estimate/estimateGaps, `agent/ui/BrickParts.tsx` |
| #115 | One to-do list (Checklist 46): the project's "Waiting on you" counts to-confirm, yours-to-do, stopped, unpriced and asks; Home lists "Yours to do" | – | `projects/plan-figures.ts`, `studio/queries.ts ownerToDos`, `assistant/home.ts needsNow` |
| #116 | Budget pots per project or plan; managers' limit; owner's undo | 0145 | `projects/acts/pots.ts` (setPot, removePot, undoPotChange, setManagerLimit), `projects/pots.ts` |
| #117 | Ours (14 Dec fixes + PAY-42), already verified on a production build | – | out of scope (its post-deploy checks are handoff ask 1) |
| #119 | Rules (Tell / Suggest / Start), read on site checks and AI answers; Start only within limits; owner's undo; managers cannot set Start | 0146 | `projects/acts/rules.ts`, `projects/events.ts checkRules`, `studio/acts/rules.ts postRuleWork`, `studio/jobs.ts ruleStart` |
| #120 | Either side asks to change a taken job's price, deadline or checklist; one ask at a time | 0147 | `jobs/acts/changes.ts` (askChange, decideChange, withdrawChange), `jobs/ui/job/Changes.tsx` |
| #121 | npm audit (cross-spawn, tar, ws, viem 2.58) | – | package.json |
| #122 | CI lock file; Activity words and export for job changes | – | `projects/activity.ts`, `accounts/export-contents.ts` |
| #123 | A new price on held money: a rise paid on top before hand-in, a cut given back at once; bonus | 0148 | `money/acts/extras.ts` (priceAgreed, fundExtra, addBonus, dropExtra, extrasFollow, confirmExtraReceipt), `jobs/acts/move.ts deliver` |
| #124 | The Money tile counts what was paid on top; the Stripe page opens by a full navigation | – | `jobs/ui/job/parts.tsx moneyTile`, `ui/ActForm.tsx leavesSite` |
| #125 | The cut asks for 5–15 bricks, ceiling 25, further plans named in Left out | – | `core/engine/cut.ts` FORMAT_RULES, LIMITS.rows |
| #126 | Onboarding tour in parts (Studio, Market, My Work, Wire, Projects, Plans); each ask ticks when the page shows it done | – | `accounts/ui/tour/{steps,targets,Tour}.ts(x)` |
| #127 | A "You" brick outside the UK gets no GOV.UK or ICO links | – | `core/engine/cut.ts abroadIn/ownerTaskIn`, `studio/board.ts` |

### Rules for this run (in every case)

- **Never post to the open Market.** Every QA job is titled "QA 15Dec …", Members only, offered to @kestrel-audits.
  - **A Rule's work always posts as `public`** (`studio/acts/rules.ts` sets no visibility, and the schema default is `public`). Never press "Post the work". Never let a Start Rule pass every limit. RU cases follow the safety line in section E.
- **Market count (MKT):** before and after every RU case, and after TR-02, record two counts.
  - Open jobs on /market as the buyer.
  - Open jobs on /market signed out.
  - Any rise in either count fails the case. Withdraw the job at once and stop the RU section.
- Credits: see the credit bound below. Stop at each cap and mark the rest N/T.
- The operator acts only on QA jobs. One browser process at a time.
- **Evidence:** every case has a screenshot of each "Must happen". Every "nothing happens" also needs a second artefact, named in the case:
  - the Stripe test-mode payment list;
  - the MKT counts;
  - the notification count before and after.
  - Save as `<ID>-<short>.png` / `.har` in this folder.
- Stripe test card 4242 4242 4242 4242 only.

### Credit bound (the whole budget)

| Spend | Count | Read again, no new send |
|---|---|---|
| Studio cuts | **3**: Cut A, Cut B, Cut C (BS-01…BS-03) | Cut A → YJ-01, OT-03 · Cut B → OT-01, BS-04 · Cut C → OT-02 |
| Tour conversation | **1** (TR-01) | TR-05 and TR-06 **skip "Send it"** with "Skip step": check before and after that the credits balance is unchanged and no new conversation exists |
| Site checks for Rules | **≤ 6** (RU-02 … RU-04e) | A failed check of an unreachable host refunds its credits. A reachable site may charge each check: record the credits before and after each check, stop at 6, mark the rest N/T |

Cuts:
- **Cut A** (tiny goal, Dublin): "Register my company and open a business bank account for a one-person coffee cart in Dublin".
- **Cut B** (huge goal, UK): "Launch a nationwide UK chain of 20 restaurants with a mobile ordering app, a franchise programme, a central kitchen, staff training academy, loyalty scheme and investor reporting".
- **Cut C** (borderline goal, abroad): "Open a 40-seat tapas restaurant in Málaga with a website, online bookings and a liquor licence".

### Fee cross-check (tick each figure as it shows)

`takeRate`: 12% up to 10,000, then 6%; minimum 5, cap 50,000.

| Case | Price change | Pay in | Given back | Released to Kestrel | Fee kept | ✓ |
|---|---|---|---|---|---|---|
| S-03 | £100 | £112 | – | £100 | £12 | ☐ |
| JC-02 | £100 → £150, unfunded | £168 (the hold re-priced) | – | – | £18 | ☐ |
| HP-01/02/03 | £100 → £150, held | £112 + £56 (£50 + £6) | – | £100 + £50 | £12 + £6 | ☐ |
| HP-04 | £100 → £80, held | £112 | £22.40 (£20 + £2.40) | £80 | £9.60 | ☐ |
| HP-05 | £100 → £150 paid → £80 | £112 + £56 | £78.40 = £56 (the rise, whole) + £22.40 (from the hold) | £80 | £9.60 | ☐ |
| HP-06a | £150 rise pending → £200 → £100 | rise £112 (£100 + £12), then none | – | – | – | ☐ |
| HP-06b | £30 (fee £5 min) → £20 | £35 | £10 (fee stays £5) | £20 | £5 | ☐ |
| HP-06b | F2 £30 → £40 | £35 + £10 (fee £0) | – | £40 | £5 | ☐ |
| HP-07 | bonus £20 on £100 | £22.40 | – | £100 + £20 | £12 + £2.40 | ☐ |
| HP-12a | C after cut, buyer cancels | – | £22.40 + £80; total ≤ £112 | £4.80 (half the fee) | £4.80 | ☐ |

### Pre-flight and test data

**PF-1 Logins.** Log in as each account below and record its role and company from the company switcher and Settings → Team. If dev-manager is not a Dev Co manager, PT-04, PT-05 and RU-05 are BLOCKED. If dev-viewer is not a Dev Co viewer, PT-06 and the viewer steps of JC-10 and HP-13 are BLOCKED.

| Account | Must be |
|---|---|
| dev-owner | Dev Co owner |
| dev-manager | Dev Co manager |
| dev-viewer | Dev Co viewer |
| dev-solo | its own company |
| dev-multi | Two Hats Studio |

**PF-2 Free.** The operator switches Two Hats Studio to Free (screenshot of /ops and of its Plans page). Switch it back at the end.

**PF-3 Jobs.** Every job is Members only, offered to @kestrel-audits, and the worker accepts it. "Joins project" means: post it from the post form with the project chosen (`jobs.post` takes `projectId`), or after posting use the project's add-a-job (`projects.addJob`). Pots count both kinds.

| Job | Price, terms | Joins project | Used by |
|---|---|---|---|
| P1 | £100, held when taken, unfunded | QA 15Dec pots | PT-01, PT-02, PT-07 (P1 is never re-priced) |
| P2 | £100, funded by card | QA 15Dec pots | PT-01 (held), PT-07 |
| P3 | £50, withdrawn after posting | QA 15Dec pots | PT-01 (not counted) |
| E1 | £100, held when taken, **unfunded** | – | JC-01…JC-08, MI-02a |
| E2 | £100, unfunded (delivering on a pending hold is allowed: `deliver` checks only state and a pending rise) | – | JC-09 |
| E3 | £100, unfunded | – | JC-10, JC-12 |
| E4, E5 | £100, unfunded (fresh, for the stale-checkout cases) | – | JC-03a, JC-03b |
| A | £100, funded by card | – | HP-01, HP-02, HP-03, EP-01, then JC-11 |
| B | £100, funded by card | – | HP-05 |
| C | £100, funded by card | – | HP-04, MI-02b, HP-12a |
| D | £100, funded, worker delivers | – | HP-07, MI-01b |
| D2 | £100, funded, worker delivers | – | HP-08 |
| F | £30, funded | – | HP-06b |
| F2 | £30, funded | – | HP-06b (rise) |
| G | £100, **paid outside Pantara** | – | JC-13 |
| H | £100, funded, rise paid | – | HP-12b (dispute) |
| I | £100, funded, rise agreed but unpaid | – | HP-12c, MI-03 |

**PF-4 Rules project.** "QA 15Dec rules" is a separate project, so the pot figures stay clean. See the safety line in section E.

**Run order:**
1. Gate D0–D1.
2. PF-1…PF-4.
3. Money regression S-03 and S-04, before any extras on the same Stripe account.
4. #116: PT-01…PT-07.
5. #120: JC-01…JC-10, JC-12, JC-13.
6. #123/#124: HP-01…HP-13, EP-*, MI-*.
7. JC-11, after HP-03.
8. #119: RU-*.
9. #115/#114: TD-*, YJ-*.
10. #125/#127: BS-*, OT-*.
11. #126: TR-*.
12. MB-01, MB-02.
13. #121/#122: RG-*.
14. The rest of the sanity cases.

JC-08(d) waits 4 minutes: start it and run JC-09 while it waits.

### D · Deploy gate

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| D0 | #126/#127 | Gate | buyer | – | GET /api/health; open /studio?tour=1, then Next to the first stop; End tour | `{"ok":true,"db":"reachable"}` (migrations 0145–0148 ran). The tour card shows the part "Studio" with "Skip Studio". If not, live is not b752247e: stop and say so | JSON + screenshot | P1 |
| D1 | #123 | Gate | buyer | Job A funded | Open /jobs/QA-A | A "Changes" section, and "Paid on top" with "Add a bonus" | screenshot | P1 |

### A · #120 job changes (`jobs.askChange` / `jobs.decideChange` / `jobs.withdrawChange`)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| JC-01 | #120 | Happy path: deadline + checklist | buyer → worker | E1 accepted, unfunded | Buyer: Changes → Ask for a change → deadline +10 days, 3 checklist lines, note "QA" → Ask the other side. Worker: open the notice → Agree → confirm | Buyer reads "You asked · <date>", with `deadline a → b` and `checklist 2 items → 3 items`. The worker's notice reads "Harbor Mint Labs asks to change QA-E1: deadline …, checklist (3 items)". After Agree: "Agreed. QA-E1 now has the new terms." The Due tile shows the new date; the checklist has 3 items; "The terms have moved" shows "date agreed" and "checklist agreed"; History shows "Change asked" and "Change answered"; the buyer's notice reads "Agreed: QA-E1 is changed" | screenshots of both sides, the notices | P1 |
| JC-02 | #120 | Price on an unfunded hold | worker → buyer | E1, hold pending, **no checkout opened**; PT-* done | Worker asks £150 → buyer Agree | The message ends "Pantara's fee is worked out again on the new price." Money and the job show "Fund £168 … including Pantara's fee". £112 is gone from the Money list, the job tile and the notice | Money + job screenshots | P1 |
| JC-03a | #120 | **Stale checkout, higher price** (candidate bug) | buyer, worker, operator | E4 accepted, unfunded | Buyer: Fund it → reach the Stripe checkout for £112 and **do not pay**; keep the tab. In another tab: worker asks £150, buyer Agrees. In the old tab, pay £112 with 4242. Wait 2 min | **Pass only if:** the hold is not marked funded at £112 against a £168 hold, **and** the job or a notice tells the buyer that the £112 arrived and was not taken as the job's payment. Being charged with nothing said is a **bug**. The operator sees the fault "payment for hold … is 11200 GBP, the hold is 16800 GBP; left pending for an operator" at /ops/platform. Refund path: the operator refunds the stray £112 in Stripe test mode, and the refund is recorded | Stripe test payment list (1 charge £112, then its refund), job + Money screenshots, /ops fault | P1 |
| JC-03b | #120 | **Stale checkout, lower price** (sibling) | buyer, worker, operator | E5 accepted, unfunded | As JC-03a, but agree £80 (hold £89.60) while the £112 checkout is open, then pay it | Same pass rule: no silent funding at the wrong amount, the buyer is told, the fault is visible at /ops, and the operator refunds | same as JC-03a | P1 |
| JC-04 | #120 | One ask at a time, concurrent | buyer, worker | E1, no open ask | Open the Ask form in both logins. The buyer submits first; the worker submits from the stale form | The buyer's ask stands. The worker is refused: "The other side has asked for a change already. Agree or decline it first." After a reload the worker sees Agree / Decline and no Ask form | both screenshots | P1 |
| JC-05 | #120 | Replace own ask, take it back | buyer, worker | E1 | Buyer asks for deadline X, then "Ask for something else instead" → price £120, then "Take it back". The worker presses Agree on a tab opened before the take-back | The first ask reads "Taken back" and the second stands; the worker saw only the second. Take it back → "Taken back. The job keeps its terms." The worker's stale Agree → "That change was answered already." | screenshots | P2 |
| JC-06 | #120 | Decline | worker → buyer | E1, buyer asked a deadline | Worker Decline | "Declined. The job keeps its terms." The buyer's notice reads "Your change to QA-E1 was declined"; the terms are unchanged; the buyer can ask again | screenshots | P1 |
| JC-07 | #120 | Checklist re-ticks | worker, buyer | E1 with 3 criteria, all 3 ticked by the worker | Ask: item 1 the same, item 2 reworded, item 3 the same, add item 4 → agree. Then ask for a new line **at the top** → agree | First change: ticks kept on 1 and 3; 2 and 4 unticked. Second: ticks match by position, so every shifted item is unticked (record it) | before/after screenshots | P1 |
| JC-08 | #120 | Input edges | buyer | E1 | (a) blank / same values; (b) a past deadline; (c) 21 checklist lines; (d) deadline now +3 min, the other side Agrees after 4 min (run in the background); (e) a 1001-character note | (a) "Nothing would change: ask for a new price, a new deadline or a different checklist." (b) refused at input. (c) refused (20 at most). (d) "The new deadline has passed since it was asked. Ask again with a later one." (e) capped at 1000 | screenshots | P2 |
| JC-09 | #120 | Locked once handed in | buyer, worker | E2 accepted, unfunded | 1. Buyer asks a new deadline. 2. Worker Delivers (allowed on a pending hold). 3. Worker presses Agree on the notice opened before step 2. 4. Worker presses Decline. 5. Buyer opens Changes | 3: "The work has been handed in, so its terms no longer change. Only a bonus may be added now." 4: "Declined. The job keeps its terms." 5: no Ask form; the line "The work has been handed in, so its terms no longer change. The payer may still add a bonus." | screenshots | P1 |
| JC-10 | #120 | Permissions | dev-solo, dev-viewer, operator, signed out, buyer | E3 with an open buyer ask | Open /jobs/QA-E3 as each login. dev-solo replays captured askChange / decideChange / withdrawChange posts (ids from the buyer's network log). The buyer presses Agree on their own ask via a stale form | Third company (dev-solo): no Changes section, and every replayed act refused ("Only the poster or the holder can do that.") or 404; the ask is unchanged. A viewer of a party: controls disabled with WhyNot "Only an owner or a manager can do that." Operator: record whether Changes shows (the code shows it to the two sides only). Signed out: 307 /enter. Own ask: "You asked for this change; the other side agrees or declines it." | screenshots + HAR | P1 |
| JC-11 | #120 | Invoice line | buyer, worker, dev-solo | after HP-03 (Job A released) | Open the work and fee invoices from Money → invoices; dev-solo opens the same URL | "Changes both sides agreed on QA-A" with `price £100 → £150` and its date, the same on both sides; the PDF downloads; dev-solo gets 404 | screenshots + PDF | P2 |
| JC-12 | #120 | Price locks | buyer, worker, operator | E3 put into dispute (deliver → not what I asked → dispute); a pending hold marked "sent", if the rail offers it | (a) ask anything on the disputed job; (b) ask a price on the "sent" hold | (a) "The job is in dispute; a person at Pantara decides it." (b) "A payment for the current price is on its way…". (b) is N/T if card has no "sent" step | screenshots | P2 |
| JC-13 | #120 | **Paid-outside fee not re-priced** (candidate bug) | buyer, worker | G (paid outside), accepted; the outside fee invoiced at £12 | Worker asks £200, buyer Agrees. Open Money → fees owed / invoices | design/08 says the fee is worked out again. Expected from the code: the owed fee stays £12, against the £24 due on £200, **under-collected by £12**. Record the invoice line text and amount of the outside fee after the change | screenshots | P2 |

### B · #123 price on held money, bonus (`money/acts/extras.ts`)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| HP-01 | #123 | Rise asked, hand-in blocked | worker → buyer | A held at £112 | Worker asks £150 → buyer Agree. Worker presses Deliver | Agree reads "The payer now pays in £56 more, the extra and Pantara's fee on it; the work is handed in once it is." The buyer's Paid on top shows "£50 more for the agreed price · £56 with Pantara's fee of £6" and Pay £56. The worker reads "Waiting for the payer to pay it in. The work is handed in once it is." Deliver refused: "The higher price both sides agreed is not paid in yet (£56 with Pantara's fee)…" | screenshots of both sides | P1 |
| HP-02 | #123/#124 | Rise paid by card | buyer, worker | HP-01 | Buyer Pay £56 → Stripe 4242 → return. The worker Delivers | The row reads "Paid in, held with the rest". The Money tile on both sides reads "£168 held", sub "£56 of it paid on top · Releases on both ticks". The worker's notice: "QA-A: the £50 more for the new price is paid in". Deliver now works | screenshots, notice, Stripe list (1 new £56 charge) | P1 |
| HP-03 | #123/#124 | Release with a rise | buyer, worker | HP-02, delivered | Both tick → wait ≤ 2 min | £100 hold and the £50 rise each sent to Kestrel (two tr_… transfers); fees £12 + £6. The worker's Money shows both. The tile sub adds "; £50 paid on top, sent to Kestrel Audits". A separate work invoice for £50 and a fee invoice for £6; the main invoice lists "Paid on top of QA-A, each on its own invoice" | Money on both sides, invoices | P1 |
| HP-04 | #123 | Cut on a held card job | buyer → worker | C held at £112, no rise | Buyer asks £80 → worker Agree | "£22.40 goes back to the payer now, the difference and Pantara's fee on it." The buyer's notice: "£22.40 is going back to the card that paid for QA-C". Refund re_… £22.40 under Money → refunds. The tile reads "£89.60 held"; History "Lower price given back" | screenshots, Stripe list (1 refund £22.40) | P1 |
| HP-05 | #123 | A cut takes the rise first | buyer, worker | B: rise to £150 paid (£168 held) | Agree a cut to £80 | £78.40 back. The rise row reads "Given back to the payer · the agreed price came down" (£56), then £22.40 comes off the hold. Two refunds, one per payment. The tile reads £89.60. Tick the fee cross-check | Stripe list (2 refunds), screenshots | P1 |
| HP-06 | #123 | Rise replaced; minimum-fee edges | buyer, worker | an A-like held job; F (£35 held); F2 | (a) agree £150 (the £56 rise stays unpaid), then £200, then £100. (b) F: agree £20. F2: agree £40 | (a) the first rise goes; the second reads "£100 more · £112 with fee £12"; then nothing pending and no refund. (b) F: £10 back, the fee stays £5. F2: a £10 rise with a £0 fee; record the copy "Pantara's fee of £0" | screenshots, Stripe list | P2 |
| HP-07 | #123 | Bonus after hand-in, paid | buyer, worker | D delivered, £112 held | Buyer: Add a bonus £20, note "QA thanks" → read the fee preview → Add → Pay £22.40 (4242). Both tick | The preview reads "…£1.20 on a bonus of £10, £12 on £100". Then "Bonus of £20 added. Pay £22.40…". The worker is told only once it is paid, with the note. On release the bonus goes to Kestrel on its own invoice | screenshots, invoices, Stripe list | P1 |
| HP-08 | #123 | Bonus unpaid at confirm; drop; one at a time | buyer, worker | D2 delivered, held | (a) add a bonus, then try a second; (b) Drop the bonus; (c) add again, do not pay, both tick | (a) "A bonus waits to be paid in already. Pay it or drop it first." "Add a bonus" is hidden. (b) "Bonus dropped. Nothing was paid in." (c) The bonus reads "Dropped", why "not paid in before the job was released"; nothing charged; record whether anyone is told | screenshots, Stripe list (no bonus charge), notification counts before/after on both sides | P2 |
| HP-09 | #123 | Bonus refusals and input | buyer | E3 (pending), a released job, D | A bonus on E3; on a released job (forged form); amounts 0, abc, 1.234, 10000000 | E3: "Pay in the job's price first; a bonus goes on top of money already held." Released: no form; forged → "The job's money has been released; a bonus is added before you confirm." Inputs: "write a number with up to two decimals" / "more than zero" / "more than a job may carry" | screenshots | P2 |
| HP-10 | #123 | USDC keeps its price | buyer, worker | **BLOCKED unless** an accepted USDC job with escrow held exists **and** a testnet wallet is set up (check at PF time) | Open Changes; ask a price via a crafted form; look for Add a bonus | The price field is replaced by "The money is held in USDC, where the price cannot change after it is paid in…"; the crafted ask is refused the same way; no bonus form; deadline and checklist asks still work | screenshots | P1 (BLOCKED) |
| HP-11 | #123 | Pending USDC hold re-priced | buyer | **BLOCKED unless** an accepted, unfunded USDC job exists | Agree a price change | The hold is re-priced with no fee: amount = the new price | screenshot | P3 (BLOCKED) |
| HP-12 | #123 | Extras follow cancel and dispute | buyer, worker, operator | C (after the cut), H (rise paid), I (rise agreed, unpaid) | (a) The buyer cancels C alone. (b) H: deliver → buyer "not what I asked" → dispute → operator Split 60. (c) I: the buyer cancels while the rise is still unpaid | (a) £80 back, the fee kept, half of it to Kestrel; total refunds on C ≤ £112 (cross-check). (b) The rise comes back whole to the buyer, fee included; the split applies to the hold only (DEVIATIONS 2026-12-15). (c) The unpaid rise reads "Dropped" with why "not paid in before the job was cancelled"; no charge for it. Activity and History words readable | Money on both sides, ops, Stripe list | P1 |
| HP-13 | #123 | Each side's view, forged acts | buyer, worker, dev-viewer, dev-solo, operator | after HP-02 and HP-04; a pending rise or bonus to forge against (the extra id from the buyer's HAR) | Compare the job page (tile, Changes, Paid on top, History), Money and invoices for both sides. The worker replays fundExtra, dropExtra and addBonus posts. A viewer of a party company opens Paid on top. dev-solo replays the same three. The operator opens /ops/money | The worker never sees Pay / Drop / Add a bonus; the replays are refused with "Only the company that posted this job can do that." and nothing changes (row state the same, no new charge). The viewer sees amounts but controls disabled with WhyNot "Only an owner or a manager can do that." dev-solo: refused or 404, no state change. Amounts the same on both sides. The operator sees the extras section, with no errors | side-by-side screenshots, HAR, Stripe list | P2 |

### C · #124 money tile, Stripe navigation

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| EP-01 | #124 | Tile counts paid-on-top | buyer, worker | A at HP-02 and at HP-03 | Read the Money tile at each stage | Held: "£168 held", "£56 of it paid on top · …". Released: the sub adds "; £50 paid on top, sent to you" (worker) or "sent to Kestrel Audits" (buyer). Record the wording in between, before the transfer settles | screenshots | P1 |
| EP-02 | #124 | Stripe page opened directly | buyer | an unfunded QA job, and a pending rise | DevTools open (console + network, preserve log): Fund it, then Pay £56 | A full navigation to checkout.stripe.com; **no** failed `_rsc` or fetch to checkout.stripe.com; no CORS error or "Failed to fetch RSC payload" in the console | HAR + console | P1 |
| EP-03 | #124 | Navigation regression | buyer | – | Stripe back/cancel and success returns; in-app redirects (Ask for a change → #changes, Mark done → Run) | Returns land on /jobs/<code> in the right state; in-app redirects stay soft (no full reload; rail and badge kept) | screenshots | P2 |

### M · Idempotency and double submit (new)

Method for each: double-click the button within 300 ms, **and** replay the captured form post once from DevTools ("Copy as fetch", run twice). Each case ends with a check that Money and the Stripe test payment list show exactly one movement.

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| MI-01 | #123 | Pay and Add a bonus twice | buyer | (a) a pending rise (an A-like job); (b) D before HP-07 | (a) Pay £56 double-clicked, then replayed. (b) Add the bonus double-clicked, then replayed | (a) One hold_extras row; the same Stripe session handed out again ("Taking you to the payment page you opened before"), or the second refused; exactly **one** £56 charge after paying. (b) One bonus row; the second refused "A bonus waits to be paid in already…" | Stripe list, HAR, screenshots | P1 |
| MI-02 | #120/#123 | Agree in two tabs | buyer, worker | (a) E1 with a price ask; (b) C with a cut ask, before HP-04 | Open Agree in two tabs; submit both | One re-price ((a) the hold amount changes once); (b) **one** £22.40 refund; the second tab refused "That change was answered already." | Stripe list, Money, screenshots | P1 |
| MI-03 | #123 | Deliver twice with a rise unpaid | worker | I (rise unpaid) | Double-click Deliver; replay it | Both refused "…not paid in yet…"; the job stays accepted; one History entry at most | screenshots, HAR | P2 |
| MI-04 | #116 | Pot Undo double submit | buyer | a pot change to undo | Double-click Undo; replay it | One undo; the second "That change is undone already."; one "Pot change undone" in Activity | screenshots, HAR | P2 |

### D · #116 budget pots (`projects.setPot` / `removePot` / `undoPotChange` / `setManagerLimit`)

Run before JC-02. Figures assume P1/P2/P3 as listed, none of them re-priced.

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| PT-01 | #116 | Owner's pot and what it counts | buyer | "QA 15Dec pots" with P1 (unfunded), P2 (held), P3 (withdrawn) | Budget → Add pot: "rest of the project", £500, once, per-item £150 → Save | "…: £500. Pantara holds no money in it…". Committed £112 (P1), held £112 (P2), P3 not counted, used £224, left £276. Activity "Pot set up: …" | screenshots | P1 |
| PT-02 | #116 | 80% warning once | buyer | PT-01 pot | Lower the pot to £250 (used ≥ 80%) → save twice | One warning notice for this period, not two | notification count before/after | P2 |
| PT-03 | #116 | Validation | buyer | – | per-item £600 on a £500 pot; a second "rest" pot; a plan pot for a plan in another project (crafted); a 61-character name; a EUR pot over GBP jobs | "The per-item limit cannot be more than the pot." / "The project has a pot for the rest of its jobs already." / "That plan is not in this project. A pot never spans projects." / input error / GBP jobs listed as another currency and not counted | screenshots | P2 |
| PT-04 | #116 | Manager limits | dev-owner, dev-manager | PF-1 ok; a Dev Co project | Owner: "Managers may set pots up to £300". Manager: a £300 pot; £301; a EUR pot; remove a £1,000 owner pot; open the limit form. Owner sets the limit to 0; the manager tries again | £300 ok; £301 "Managers may set a pot up to £300, as the owner allowed."; EUR "Managers may set pots in GBP only…"; the £1,000 remove refused; no limit form (or "Only an owner sets how far managers may go."); at 0 "An owner has not let managers set pots yet…" | screenshots | P1 |
| PT-05 | #116 | Undo | dev-owner, dev-manager | PT-04 changes | Owner: Undo the newest change; Undo an older change to the same pot; the same Undo twice; remove a pot, then Undo the removal. Manager: look for Undo | Newest: back to before, Activity "Pot change undone: …". Older: "The pot changed again since. Undo the newest change first." Twice: "That change is undone already." The removal undone: the pot back with the same size and rule. Manager: no Undo | screenshots | P1 |
| PT-06 | #116 | Viewer | dev-viewer | a Dev Co project with a pot | Open Budget | Pots readable; no Add / Save / Remove; WhyNot where a control would be | screenshot | P2 |
| PT-07 | #116×#123 | Pot vs money paid on top (candidate gap) | buyer | P2: agree £150 and pay the £56 rise (after the HP section), then release | Read the pot's held / spent before and after | `projects/pots.ts jobUse` reads only the hold amount, so the £56 is probably not counted. Record held / spent; design/46 expects the pot to count what the buyer pays | screenshots | P2 |

### E · #119 Rules (`projects.setRule` etc., `checkRules`, `studio.ruleStart`)

**Safety line (every RU case with work attached):**
- Use the separate project "QA 15Dec rules".
- Each Suggest/Start Rule's work is kept unable to post on live by **one deliberate limit that is checked before the run**. The limit is named per case. RU-04f has no Start Rule at all.
- Take the MKT counts before and after. Never press "Post the work" or "Allow".
- **RU-04e is not run** if the Free company's pot would fit the work: that is the one setup that posts.
- To cross a site Rule: run a site check on /seo/site for the Rule's host. An unreadable site crosses any site Rule, and a failed scan refunds its credits (`seo/jobs.ts runScan`). Use a host that does not answer; if /seo/site refuses it, use a reachable site with failed checks and line 0, recording the credits.
- Changing a Rule's line re-arms it (state back to unknown).
- **≤ 6 site checks.**

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| RU-01 | #119 | Tell Rule, switch | buyer | rules project | Rules → Add Rule: website check, host "https://www.<host>/x", line 0, Tell me → Add. Switch off, switch on. Host "not a host"; AI mentions line 150 | The host stored bare; "Rule set: <host> passes every website check. It is read on each weekly check."; Activity "Rule set", "Rule switched off" / "on"; "Name the website the weekly checks read…"; "A share of answers is at most 100%." | screenshots | P1 |
| RU-02 | #119 | Crossing, once | buyer | RU-01 Rule on (Tell, no work) | MKT. Site check (1). A second check (2). Switch the Rule off; a check (3) | Check 1: the owner's notice "Rule crossed: …"; Activity "Rule crossed: … (the site could not be read / N problems)". Check 2: no new notice. Check 3: nothing. MKT unchanged | notification count after each check, Activity, MKT | P1 |
| RU-03 | #119 | Suggest, put off | buyer | Suggest Rule with full work (£50, 7 days). **Limit held:** Suggest never posts by itself, and "Post the work" is never pressed | MKT. Re-arm, check (4). Read project Rules and Home "Needs you now". Press **Not now** | The work is on the to-do list ("A Rule suggests it · <project>" on the owner's Home). Not now → "… is off your to-do list…"; Activity "Rule work put off". MKT unchanged. Finding: "Post the work" would post public | screenshots, MKT | P1 |
| RU-04a | #119 | Start held: no project pot | buyer | Start Rule, full work £50. **Limit held:** the project has no "rest" pot (check before) | MKT; re-arm; check (5) | Notices "Pantara is starting … within your limits", then "Pantara asks first: …" (record the contradiction). The to-do reason reads "No pot covers this project's own work. Add a pot for the rest of the project…". MKT unchanged; My Work has no new job | notification count, to-do, MKT | P1 |
| RU-04b | #119 | Start held: per-item 0 | buyer | Add a rest pot £500 with per-item **0** (check before) | MKT; re-arm; check (6) | Reason "Pantara asks before every spend until you set a limit."; the first-time offer Allow / Not now shows. Press **Not now** only, never Allow. MKT unchanged | screenshots, MKT | P1 |
| RU-04c | #119 | Start held: above per-item | buyer | per-item **£40**, work £50 (£56 with the fee); confirm both figures on screen before the check | Only if checks remain: MKT; re-arm; check | "It is above what Pantara AI may spend per item without asking." MKT unchanged. Over the cap → N/T | screenshots, MKT | P1 |
| RU-04d | #119 | Start held: pot left | buyer | per-item £100, pot £50 (left < £56); confirm "left" on screen before the check | Only if checks remain | "It does not fit in what is left in the pot." MKT unchanged. Over the cap → N/T | screenshots, MKT | P1 |
| RU-04e | #119 | Start held: plan open jobs | buyer in Two Hats Studio (Free after PF-2) | Free project at its open-jobs cap, **and** a pot that does not fit (left < £56) as a second guard. BLOCKED if PF-2 failed | Only if checks remain | Held with a refusal (pot or cap); nothing posted; MKT unchanged. Over the cap → N/T | screenshots, MKT | P2 |
| RU-04f | #119 | Readiness | buyer | – | Set a Start Rule with no brief and no price | Refused "To start the work, it needs a brief of a sentence or two and a fixed price." No Rule saved | screenshot | P2 |
| RU-04g | #119 | Start within every limit | – | – | **Not run on live:** it posts a public Market job in the owner's name. Dev to run it on staging, or add Members-only / an offer to Rule work | – | – | P1 (BLOCKED) |
| RU-05 | #119 | Managers can't set Start | dev-manager, dev-owner | PF-1 ok; a Dev Co project with **no pot** (so nothing can post); dev-owner sets one Start Rule with full work on it | Manager: add a Start Rule; edit / switch / remove the owner's Start Rule; add Tell (ok); Suggest with work above the managers' limit | Start: "Only an owner lets a Rule start work without asking. Pick Tell me or Suggest the work." for add, edit, switch and remove. Tell works. Above the limit: "Managers may set Rules up to …". No Undo shown; no Rule to-dos on the manager's Home. No site check is run | screenshots | P1 |
| RU-06 | #119 | Undo from the change list | buyer | RU-01…RU-04 changes | Undo a Rule change, a switch, a removal; an older change; one Undo twice | Restored with state "unknown"; Activity "Rule change undone: …"; older → "The Rule changed again since. Undo the newest change first."; twice → "undone already". MKT unchanged (an undo never posts) | screenshots, MKT | P1 |

### F · #115 to-do list, #114 Yours never priced

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| TD-01 | #115 | Project and Home agree | buyer | the 14 Dec bookkeeping project (Yours rows) + a QA job delivered in a project | Read the project's "Waiting on you" count and sub, Home "Needs you now", and the /projects card | Sub "N to confirm · M yours to do". Home lists each open Yours row as "Yours to do · <project>", linking /projects/<code>#run, and the confirm as Your move. The /projects card counts the same | screenshots | P1 |
| TD-02 | #115 | Mark done moves everywhere | buyer | TD-01 | Mark one Yours row done on Run | It leaves Home and the waiting count; Made +1; the whole-work total unchanged; the board reads "Done by you" | screenshots | P1 |
| TD-03 | #115 | Lists that differ (candidate) | buyer | a project with a stopped AI piece or an unpriced brick; the Rule work from RU-03 (before Not now) | Compare the project's count with Home | The project counts stopped / unpriced / asks, but Home does not list them; Home lists Rule work, which the project count leaves out. Record each difference against "one list" | screenshots | P2 |
| TD-04 | #115 | Cap and conversation-linked plan | buyer | > 6 to-dos; a plan linked only by the project's conversation | Home | Six rows plus "more"; the conversation-linked plan's Yours rows show | screenshot | P3 |
| YJ-01 | #114 | Board never prices a You brick | buyer | Cut A (read, no new cut) | Read every You brick, the plan total, the canvas head, Insights | "Yours to do" tag; "Never posted" where a price would be; not in the plan cost or Insights money | screenshots | P1 |
| YJ-02 | #114 | Legacy plan | buyer | a plan cut before #114 with priced You rows (14 Dec) | Open the board and the project | The You rows are now unpriced; totals lower by those prices | before (14 Dec evidence) / after | P2 |
| YJ-03 | #114 | Fit to budget, posting | buyer | a plan with a budget and You rows | Fit prices to the budget; try to post a You row | The You rows stay unpriced; posting refused: "Row N is yours to do: only the owner can, so it stays on your to-do list." | screenshots | P2 |

### G · #125 brick sizing (the 3 cuts)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| BS-01 | #125 | Tiny goal (Cut A) | buyer | credits | Studio new chat → Cut A → answer/skip → plan | Few bricks, none padded (no testing, launch or go-live rows); owner acts are You bricks; titles ≤ 7 words | board, plan | P1 |
| BS-02 | #125 | Huge goal (Cut B) | buyer | credits | Cut B | ≤ 25 bricks; Left out names each further plan ("A second plan: …") with what it covers and why; the first plan whole | board, Left out | P1 |
| BS-03 | #125 | Borderline goal (Cut C) | buyer | credits | Cut C | 5–15 bricks; the website one brick with its parts as checks; legal documents as an AI draft plus a solicitor's check-and-sign; repeating work one brick saying how often | board | P1 |
| BS-04 | #125 | Ceiling side effects (candidate) | buyer | Cut B (read, no new cut) | Count the rows; look for the forms check, the solicitor check and company set-up | 5–15 is only asked of the model; rows past 25 are dropped by `normaliseCut` with no Left out line; at 25 the added rows are skipped by their cap. Record what is missing | board | P2 |

| BS-05 | #125 | Goal clause coverage (R2-1) | buyer | each of Cut A/B/C + the Dev Co plan 01a279dd (read) | Split the goal into clauses; map each to a brick title or a Left out line; list rows nobody asked for and the goal does not need (testing, extra campaigns, stock, raises) | Every clause maps to a brick or Left out (FAIL if silently dropped). Over 15 bricks is FAIL only when rows are padded (a deliverable split into steps, one doer over two rows, unasked rows); over 25 needs Left out further plans | clause→brick table, board | P1 |
| YJ-04 | #114 | Owner-only acts are You (R2-2) | buyer | Cut A/B/C + Dev Co plan 01a279dd (read) | Table of every brick: title, kind (You / Market / Pantara AI), price | Registrations (tax, VAT, AML), opening a bank account, licences are unpriced You bricks, never priced Market rows; record any that slip with the exact title | title/kind/price table | P1 |

### H · #126 onboarding tour (1 conversation)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| TR-01 | #126 | Studio part, real conversation | buyer, 1440 | credits; empty Studio | Help → Take the tour (or ?tour=1). Do each ask: pick a goal, type an idea, send, answer or Make the plan, say yes, open a block, Open project | Each ask ticks only once the page shows it (text typed, message sent, the reply's phases busy → asking → proposed, the plan made, a brick open, the project page). Auto stops move on by themselves. The cost reads "a few credits" | video | P1 |
| TR-02 | #126 | The other parts tick honestly | buyer | after TR-01; MKT before | Market (type, Grid, open a job), My Work (switch side), Wire (type, Following), Projects (open, List, open a fold), Plans (six months, investors). Press Next once without doing each | Without doing it: the button reads "Skip step" and nothing ticks. Doing it: it ticks. The Wire text never posts; "Try six months" changes no plan and charges nothing. MKT unchanged; no new Wire post | video, MKT, Stripe list | P1 |
| TR-03 | #126 | Skip per part, Back, finish | buyer | – | "Skip Market" from its 2nd stop; Back from My Work's 1st stop; Done at the end; reload any page | Skip lands on My Work's first stop; Back returns into Market; after Done the tour is not offered again (cookie); Help still runs it | video | P1 |
| TR-04 | #126 | Refresh mid-tour (observational) | buyer | – | Reload at a Market stop and at the Studio "busy" phase | **Observation, not pass/fail:** record what happens (progress is React state only). The one pass rule: no overlay or wall is left blocking clicks | screenshots | P2 |
| TR-05 | #126 | Mobile 390 | buyer, 390×844 | credits balance noted | ?tour=1; at "Send it" press **Skip step** (check the box still holds unsent text) | Card docked above the bar; wide-only stops skipped; the "Your plan" phone stop; lit targets on screen; buttons ≥ 44 px; no horizontal scroll. Credits balance unchanged; no new conversation | screenshots, credits before/after | P1 |
| TR-06 | #126 | Free company, empty lists | buyer in Two Hats Studio (Free after PF-2; else BLOCKED) | credits balance noted | Run the tour; Skip step at "Send it" | Stops whose `only` check fails (no projects, no Wire posts) pass over cleanly; nothing posted or accepted; credits unchanged | screenshots, credits, MKT | P2 |

### I · #127 owner's tasks abroad

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| OT-01 | #127 | UK keeps GOV.UK | buyer | the 14 Dec Leeds bookkeeping plan + Cut B (read, no new cut) | Open each You brick and the project's Run | GOV.UK links (open 200); "Government Gateway" wording | screenshots, link statuses | P1 |
| OT-02 | #127 | Abroad drops GOV.UK (Cut C) | buyer | Cut C (read) | Same | No gov.uk / ico.org.uk links; "Your login for the tax office's online service", "personal tax number", "activity code"; non-UK links (Xero) kept | screenshots | P1 |
| OT-03 | #127 | Dublin (candidate bug) | buyer | Cut A (read) | Same | Expected: no GOV.UK (Ireland is abroad). `PLACE_ABROAD` has "ireland" but not "dublin", so a plan that names only Dublin likely still links GOV.UK. Record | screenshots | P1 |
| OT-04 | #127 | Company country ignored (candidate) | buyer / any live account | an existing plan of a company whose country is not the UK and whose words name no place (look; no new cut) | Open its You bricks | The PR says a non-UK company gets no GOV.UK link. The code reads only the plan's objective / why / assumed, not the company's country nor the answers. Record; N/T if no such plan exists | screenshots | P2 |

### MB · Mobile 390 for money and projects (new)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| MB-01 | #120/#123/#124/#116 | Money at 390 | buyer, worker, 390×844 | a job with an open ask (E1 or E3), a job with a pending rise (I), D2, the PT-01 pot | Open: the Changes form and an open ask (Agree / Decline / Take it back); Paid on top with Pay / Drop / Add a bonus; the Money tile; Budget pots | No horizontal scroll; the Pay, Agree, Decline, Take it back and Add the bonus targets ≥ 44 px (measure with DevTools); no text clipped; the ActForm confirm readable | screenshots + measured sizes | P1 |
| MB-02 | #119/#115 | Rules and to-do at 390 | buyer, 390×844 | the rules project, Home with Yours rows | Project Rules list (switch, Undo, Not now); Home "Needs you now" Yours to do | No horizontal scroll; targets ≥ 44 px; each row's link opens the right project section | screenshots + sizes | P2 |

### J · #121 / #122 regression smoke

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| RG-01 | #122 | Activity words | buyer | after A, B, D, E1 | Project Activity and job History | "Change to its terms asked / decided / taken back", "Payment on top asked for / paid in", "Bonus dropped", "Lower price given back", the Pot and Rule lines; no raw event names | screenshots | P2 |
| RG-02 | #122 | Export | buyer | after the JC cases | Settings → Privacy and data → Build my export | Completes; holds job_changes ("Changes you asked for to a taken job's price…"). Note: hold_extras (bonus notes), project_rules and pots are not exported (the test checks only `*_person_id` columns) | export JSON | P3 |
| RG-03 | #121 | viem / USDC smoke | buyer | – | Money in the USDC view, a USDC job page, the testnet faucet | Pages load; the wallet section renders; no console errors | screenshots + console | P2 |

### K · Full sanity (House = Harbor Mint; Free = Two Hats Studio after PF-2)

| ID | PR | Area | Login | Preconditions | Steps | Must happen | Evidence | Pri |
|---|---|---|---|---|---|---|---|---|
| S-01 | all | Every area, House | buyer | – | Home, Studio, Market, My Work, Wire, Projects (+ a project and its Insights), Plans, Money (list, payouts, invoices), Settings, notifications | Each loads; no console errors; no raw event names; numbers match across Home, the project and Insights | screenshots + console | P1 |
| S-02 | all | Every area, Free | dev-multi in Two Hats Studio (Free after PF-2; else **BLOCKED**) | – | Same; a plan of more than 9 jobs if the company has one (no new cut) | Same, plus the Free limits: one project; rows past 9 Locked with a /premium link | screenshots | P1 |
| S-03 | money | Money regression (run first) | buyer, worker | – | £100 held when taken → pay 4242 → deliver → both tick | £100 released to Kestrel, fee £12; invoices; Paid on top shows only "Add a bonus" while held | Money on both sides, Stripe list | P1 |
| S-04 | money | Cancel regression (run first) | buyer, worker | – | A held job → the buyer cancels alone | £100 back to the card, the £12 fee kept, £6 to Kestrel (as R44-1) | Money on both sides, Stripe list | P1 |
| S-05 | projects | Projects regression | buyer | P-RJAAACB, P-RJAAABR | Counts on the /projects card, the header, List and Insights; the ₹ budget reads "not compared" | As on 13–14 Dec (R47, R49) | screenshots | P2 |
| S-06 | studio | Studio regression | buyer | an existing conversation | Reopen it; the board; edit a brick title; Insights; no credits spent | Board totals equal the canvas head and the plan page; credits unchanged | screenshots | P2 |
| S-07 | ops | Operator | operator | after B and E1 | /ops/money (extras), /ops/platform jobs (studio.ruleStart, money.returnCut, money.settleExtra), faults | No failed jobs other than the JC-03 faults | screenshots | P2 |
| S-08 | privacy | Third-party view | dev-solo, signed out | QA jobs | Open the QA job pages and invoices | No Changes, Paid on top, hold amounts or invoices leak | screenshots | P1 |

### Case map by PR

| PR | Cases | Count |
|---|---|---|
| gate | D0, D1 | 2 |
| #120 | JC-01, JC-02, JC-03a, JC-03b, JC-04 … JC-13, MI-02 (shared) | 14 |
| #123 | HP-01 … HP-13, MI-01, MI-03 | 15 |
| #124 | EP-01, EP-02, EP-03 (also HP-02, HP-03) | 3 |
| #116 | PT-01 … PT-07, MI-04 | 8 |
| #119 | RU-01, RU-02, RU-03, RU-04a … RU-04g, RU-05, RU-06 | 12 |
| #115 | TD-01 … TD-04 | 4 |
| #114 | YJ-01 … YJ-03 | 3 |
| #125 | BS-01 … BS-04 | 4 |
| #126 | TR-01 … TR-06 | 6 |
| #127 | OT-01 … OT-04 | 4 |
| mobile (#116/#119/#120/#123/#124/#115) | MB-01, MB-02 | 2 |
| #121/#122 | RG-01, RG-02, RG-03 | 3 |
| sanity | S-01 … S-08 | 8 |
| **Total** | | **89** |

**89 cases: P1 55 (2 of them BLOCKED), P2 31, P3 3 (1 BLOCKED).** BLOCKED up front: **3** (HP-10 and HP-11 unless a USDC job and testnet wallet exist; RU-04g, by design). Conditional on PF-2 (Free switch): **3** (S-02, RU-04e, TR-06). Conditional on PF-1 roles: PT-04, PT-05, PT-06, RU-05 and the viewer steps of JC-10 and HP-13; these are expected to run, since manager and viewer exist on live. Pre-flight items PF-1…PF-4 are not counted as cases.

The count is 89, not the 88 in the review, because JC-03 is split into JC-03a and its lower-price sibling JC-03b (review item 7).

### Candidate bugs to probe (code may not match the PR description)

1. **JC-03a/b** A Stripe checkout opened at the old price can still be paid after an agreed re-price. The webhook leaves the hold pending ("left pending for an operator"), so the buyer can be charged while the job still reads unfunded.
2. **JC-13** Paid-outside job: an agreed price does not re-issue the outside fee (no `job.change_decided` listener for owed fees). The fee is under-collected (£12 against £24), against design/08's "fee worked out again".
3. **RU-03 / RU-04g** Rule work posts `public` (no Members-only, no offer). The Start path posts in the Rule creator's name, with no way to keep it off the open Market.
4. **RU-04a–d** A Start crossing sends "Pantara is starting … within your limits" before the limits are checked, then "Pantara asks first".
5. **PT-07** Pots count only the hold amount: money paid on top (#123) is not counted in held or spent.
6. **TD-03** "One list" is not one. The project count includes stopped pieces, unpriced bricks and asks that Home leaves out; Home lists Rule work that the project count leaves out.
7. **OT-03 / OT-04** #127 decides "abroad" from the plan's own words only: a city not on the list (Dublin) still links GOV.UK, and the company's country is never read, though the PR says "non-UK company".
8. **BS-04** 5–15 is only asked of the model. Rows past 25 are dropped silently (no Left out line), and at 25 the forms check, solicitor check and company set-up are skipped.
9. **HP-06 / HP-08** Rise and cut fees near the minimum fee can be £0 and read "Pantara's fee of £0". A pending bonus dropped at release tells nobody.
10. Minor: `priceLock` says "held in USDC" for any held hold with no fee on top, including card holds from before the take rate (0074).

### Changes from review

| # | Required change | What was done | Cases touched |
|---|---|---|---|
| 1 | Live safety for Rules | A safety line for section E. A separate rules project. One deliberate limit per case, checked before the run. MKT counts (buyer + signed out) before and after every RU case. Allow never pressed. RU-04e not run if the pot would fit, with a second guard (a pot that does not fit). RU-05 uses a Start Rule with no pot and runs no site check | RU-01 … RU-06, RU-04a–g, TR-02 (MKT) |
| 2 | Job reuse and ordering | E split into E1 (JC-01…08), E2 (JC-09), E3 (JC-10, JC-12), plus E4/E5 for the stale checkouts. Pot jobs P1/P2/P3 kept apart and never re-priced. PT runs before JC-02, with figures stated (£112 / £112 / left £276). JC-11 moved after HP-03. F2, D2, H and I added. A "joins project" step (post with the project chosen, or `projects.addJob`). A run order section | PF-3, run order, PT-01, PT-07, JC-01…JC-13, HP-06, HP-08, HP-12 |
| 3 | JC-09 steps garbled | Rewritten as 5 numbered steps on E2 (delivery on a pending hold is allowed, checked in `deliver`) | JC-09 |
| 4 | Idempotency and double submit | New section M with a fixed method (double-click within 300 ms + one replayed post). Each case ends with a one-movement check of Money and Stripe | MI-01, MI-02, MI-03, MI-04 |
| 5 | Other side's permissions on #123 / #119 | Worker forges fundExtra / dropExtra / addBonus; a viewer of a party company on Paid on top; dev-solo replays the extras and job-change acts, expecting a refusal or 404 and no state change | HP-13, JC-10 (RU-05 already covered #119 managers) |
| 6 | Mobile 390 for money | New cases at 390×844 with measured 44 px targets | MB-01, MB-02 |
| 7 | JC-03 defined pass, refund path, sibling | Pass rule: charged with nothing said is a bug. The fault must be visible at /ops. The operator refunds the stray payment in Stripe test mode. Lower-price sibling added | JC-03a, JC-03b |
| 8 | JC-13 money consequence | £12 owed against £24 due, under-collected by £12; the invoice line text recorded | JC-13 (PT-07 kept as is) |
| 9 | Credit bound | One "Credit bound" table: 3 cuts, 1 tour conversation, ≤ 6 site checks. Each reused cut named per case ("read, no new cut"). TR-05 / TR-06 check credits before and after, and that the send was skipped. Stop at the caps and mark N/T | Credit bound, YJ-01, OT-01…OT-03, BS-04, TR-05, TR-06, RU-02…RU-04e |
| 10 | USDC cases BLOCKED up front | HP-10 and HP-11 marked BLOCKED unless a USDC job and testnet wallet exist. The BLOCKED count (3) is stated apart from the P1 total | HP-10, HP-11, totals |
| 11 | Manager / viewer pre-flight | PF-1: log in as each dev account, record role and company. Named cases BLOCKED if a role is missing; the buyer never stands in. Live facts folded in: all dev accounts are House; manager and viewer exist on live, so PT-04/05/06 and RU-05 use dev-owner / dev-manager / dev-viewer | PF-1, PT-04, PT-05, PT-06, RU-05, JC-10, HP-13 |
| 12 | Evidence for negatives | Each "nothing happens" names its second artefact: the Stripe test payment list, the MKT counts, or the notification count before and after | JC-03a/b, HP-08, HP-02…HP-07, HP-12, HP-13, MI-*, RU-02…RU-06, TR-02, TR-05, TR-06, PT-02, S-03, S-04 |

Suggestions:

| Suggestion | Taken? | Cases |
|---|---|---|
| Fee cross-check table | Taken | new table; HP-05 points to it |
| Cancel with an unpaid rise added to HP-12 | Taken | HP-12(c) on job I |
| JC-08(d) in the background | Taken | run order |
| TR-04 marked observational | Taken | TR-04 |
| S-03/S-04 before #123 | Taken | run order |
| Fold TD-04 and HP-11 | Not taken | kept as separate P3 rows so the count stays traceable to the draft; skip them on the day if short of time |

Live facts applied:
- poster@pantara.test is House.
- No live account is on Free: the Free cases use Two Hats Studio after the operator's switch (PF-2), or are BLOCKED (S-02, RU-04e, TR-06).
- "Free Plan Test" is no longer referenced.
- dev-new (unconfirmed email) is not used.

## Found in the 15 Dec round (live b752247e, issues Q15-1 to Q15-19), fixed on fix/live-qa-2026-12-15

| Issue | What must happen on the retest |
|---|---|
| Q15-1 | A card payment opened before an agreed higher or lower price is refunded automatically; the payer is told "£112 paid for J-… was not taken"; the job keeps asking for the new amount |
| Q15-2 | "Open a business bank account", "Register for VAT" and a tax ID abroad are You rows, never priced, not in "To post"; no duplicate when a row already is the act |
| Q15-3 | Paid outside Pantara: an agreed new price re-issues the unpaid fee at the new rate, same due date |
| Q15-4 | Money given back on a lower price is a "back" row in the payer's Payments |
| Q15-5 | A pot's Held and Spent include money paid on top |
| Q15-6 | After migration 0153, a ₹ budget saved before #98 reads "Budget in another currency … not compared" |
| Q15-7 | Home keeps a Yours row and a Rule row on a busy account; My Work has "Yours to do"; the project counts a delivered added job and Rule work |
| Q15-8 | A typed goal is never answered "which you picked"; a clicked example edited before sending is the member's own goal; a named launch email has its own row |
| Q15-9 | A huge goal's first plan carries its pilot site's fit-out, equipment, fire risk assessment and insurance (live model) |
| Q15-10 | At 390×844 the tour card never covers the box it points at |
| Q15-11 | A Start crossing says "Pantara started …" only after the limits pass, else "Pantara asks first" |
| Q15-12 | Lowering a pot past 80% warns "{pot} is at {n}%" |
| Q15-13 | A viewer sees the WhyNot sentence in Budget pots and Rules |
| Q15-14 | A rise given back in full reads the amount that went back |
| Q15-15 | A dropped bonus shows why, and the payer is told |
| Q15-16 | Over 20 checklist lines reads "A checklist holds at most 20 lines." (change, post and repost) |
| Q15-17 | An opened You brick reads "Yours to do", has no price box; the price chips and "N unpriced" leave You rows out |
| Q15-18 | A new plan's goal headline carries no Studio notes |
| Q15-19 | Money, pots, Rules, tour and "Open My Work" controls are at least 44 px at 390 |
| 16 Dec A | A template's company and accounts rows name no bank account or tax registration; those are You rows only |
| 16 Dec B | "Post only the N steps…" counts no You row; a done You row lets what waits on it count as ready |
| 16 Dec C | A member outside crypto never sees a crypto example in the ring, asks included |
| 16 Dec D | The ring's Previous and Next measure 44×44 on touch |
| 16 Dec E | A row naming PAYE and Corporation Tax gets no second Corporation Tax row |
| 16 Dec F | The goal headline drops "Include the standard pieces…" |
| 16 Dec G | A failed turn after only a read line still says no answer was reached |
| 16 Dec R-8 | After a template card, "turn the whole thing into a plan" cuts the typed goal; "use that template" cuts the template |
| 16 Dec F-1 | After a You row is done, "What's next" never offers that row as a post, and counts what waited on it as ready |
| 16 Dec S-1 | A You row "Register the business for tax" (working title naming Self Assessment and VAT) gets no extra Corporation Tax row |
| 16 Dec S-3 | A template built from a conversation's card keeps the bank account and tax You rows the member typed there |
