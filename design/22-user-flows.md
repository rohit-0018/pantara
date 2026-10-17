# 22 · User flows to test, from the SPEC and the SCOPE

Written 2026-10-17. Every flow below is a thing a person does from start to end, drawn from `docs/Spec Document Demo.pdf` (SPEC) and
`docs/Pantara_Scope_and_Timelinefinal.pdf` (SCOPE: money, crypto, invoices, Premium, Race, SEO & GEO, investor check). A flow passes
only when it was walked in a browser, the row it should write is in the database, and the other party sees it. Each flow names the
group (A–G) that walks it. Results go to `design/22-results/<group>.md`; a failure becomes a row in the table at the end of this file.

Accounts on local: `poster@pantara.test` / `builder@pantara.test` (`Brick-Flow-2026!`), the `dev-*@example.test` set and demo
owners (`correct-horse-battery-staple`), operator `dev-ops@example.test`. Testers make their own fresh accounts through Join so
they never consume each other's data.

## A · Accounts, people, settings, terms, security

| # | Flow | SPEC |
|---|---|---|
| A1 | Join with email + password → signed in at once → code by email → enter it → acting unlocked; before the code every act refuses and says which and why | Account 1–2; Security 1 |
| A2 | Ask for a new code; correct a mistyped address at the verify step | Account 3 |
| A3 | Sign in wrong (unknown email, wrong password): same refusal both ways; repeated failures are rate-limited with a time to retry | Account 4–5; Security 5 |
| A4 | Forgot password → code → new password → every other session ended | Account 6; U6 |
| A5 | Settings: see sessions with when/where, end one (it is gone in the other browser at once) | Account 7; Settings 3 |
| A6 | Change email → old one stays until the new one is verified | Account 8 |
| A7 | Join through an invite link; operator sees the count and the account it produced; a capped link refuses past its cap | Account 9; Admin 6 |
| A8 | Add/remove social links (optional) | Account 10 |
| A9 | Invite a colleague by email, withdraw an unused invite, the colleague joins with their own login and role | People 1–3 |
| A10 | Roles: owner does all; manager posts/accepts/messages but not admin; viewer reads only and sees why controls are unavailable | People 3; Security 8 |
| A11 | Change a role, remove a person (their sessions for that company end at once); last owner cannot be removed or demoted | People 4, 8 |
| A12 | Transfer ownership to another person on the company | People 6 |
| A13 | One person in two companies switches without signing out; acts show which person did them | People 5, 7 |
| A14 | Password change; turn on a second factor with recovery codes; sign in with it; use a recovery code | Settings 2 |
| A15 | Timezone, currency, date format change every screen at once | Settings 5 |
| A16 | Export everything (runs as a job, reports, file downloads) | Account 13; Settings 7 |
| A17 | Close the account: told before what is deleted and what is kept; completed work stays on the counterparty's record | Account 14; Settings 8 |
| A18 | Terms accepted at join with version + time; read terms and data policy; a new version asks for re-acceptance before acting; consent choices stored | Terms 1–5 |
| A19 | Gates: no query parameter (`?preview=1`), direct address or detail page opens a paid/private/operator page; operator pages 404 for members | Security 2–3; Admin 8 |
| A20 | Length caps on every typed field; no key, token or stack trace on any page or action reply | Security 6–7 |

## B · Record, public view, vouches, verification, signed out

| # | Flow | SPEC/SCOPE |
|---|---|---|
| B1 | Edit name, trade, location, size, description, fields of work; personal profile alongside | Record 4, 9 |
| B2 | Upload photo, logo, licence, certificate, insurance (type and size refused when wrong) | Record 5 |
| B3 | A licence is confirmed by somebody else, named and dated; the owner cannot confirm their own | Record 6 |
| B4 | Hide a field from public / non-members / all but counterparties; preview as stranger, member, counterparty | Record 7; Looks 8 |
| B5 | Credential link/file checked by somebody with no account | Record 8; Signed out 4 |
| B6 | Score 0–100 with components, each point traced to its event; history of movement | Record 2–3 |
| B7 | Section order and visibility, headline, pin and hide jobs, fields to be found for, score audience, directory opt-out | Looks 1–7 |
| B8 | Vanity address; reserved word refused; old address redirects; link preview | Looks 9 |
| B9 | Record views counted (no viewer identity), seen by the owner who chose to | Record 12; Looks 10 |
| B10 | Vouch: offer (field + year) → invisible until confirmed → confirm / ignore (offerer never told) → withdraw; no second vouch per pair; monthly ceiling; line saying vouches do not move the score | Vouches 1–9 |
| B11 | Report another company with reason and evidence, follow its state; appeal a decision | Record 10–11 |
| B12 | Identity check before taking work: request → operator passes/fails → dated row naming the checker; investor check for a capital brick | Account 11; SCOPE Verification |
| B13 | Signed out: home explains a job's journey; browse directory and market; open a public record; every gate says what signing in gives and returns to the destination after | Signed out 1–7 |

## C · Posting, market, a job's life

| # | Flow | SPEC |
|---|---|---|
| C1 | Post a job by hand: title, description, field, price, currency, deadline, criteria, payment terms, visibility | Posting 1–4 |
| C2 | Save a draft, reload, finish it later | Posting 6 |
| C3 | Edit while nobody holds it → history row; edit refused once held | Posting 7 |
| C4 | Withdraw with a reason (stays readable); re-post a withdrawn or handed-back job without retyping | Posting 8–9 |
| C5 | Save as template and post from it | Posting 10 |
| C6 | Invite a named company to a job instead of posting openly; they accept or decline | Posting 5 |
| C7 | Market: filter by field, price, deadline, state, terms, society; word search; sort; typical price beside each job; save a job; save a search and be told of a new match; accept from the list | Market 1–10 |
| C8 | Directory: filters, search, sort, delivered work on each result, shortlist + compare, invite from shortlist, suggested suppliers for my job | Finding 1–10 |
| C9 | Ask the poster a question; others read the answer | Job 3 |
| C10 | Counter-offer price/deadline → poster accepts or refuses | Job 5 |
| C11 | Hand back before starting (not a failure); hand on to another company with the poster's agreement | Job 6–7 |
| C12 | Refusals: accept a job you may not take (unverified, own job, society-only, already held) and read why | Job 9 |
| C13 | Two companies accept at the same instant: only one wins | Job U2 |
| C14 | Work list: both sides, split by whose move, overdue/next, every move runs from here, filters, open the counterparty or pair page, export | Work list 1–8 |
| C15 | Deliver → both tick → paid (the happy path, re-run with the fixes) | SCOPE journey 06–08 |
| C16 | Dispute instead of ticking → operator decides release / refund / split → both sides read the reason | SCOPE held funds |
| C17 | A job passes its deadline unaccepted → expired | Job states |

## D · Studio, projects, assistant, prices

| # | Flow | SPEC |
|---|---|---|
| D1 | Studio: a sentence that fits a written-up trade → template cut | Studio 1–2 |
| D2 | A sentence across several trades → the model cuts it whole, each row with title, field, scope, criteria | Studio 2, 6 |
| D3 | A sentence that is not work Pantara prices → plain refusal, no credits spent | Studio 11, U5 |
| D4 | Edit rows: rename, re-scope, re-price, split, merge, delete, add; set what blocks what; a loop is refused; totals of cost and weeks move | Studio 4–5, 7 |
| D5 | Prices from settled work with the sample named; thin sample says so | Studio 3, U3 |
| D6 | Save, leave, reopen the plan; post one row alone, then the rest joins the same project | Studio 8–9, U2 |
| D7 | "You could do it yourselves" vs needs a supplier | Studio 10 |
| D8 | Project: blocked/open/done, add/remove/reorder, different holders, cost/committed/remaining, invite a company with a part, timeline from stored dates, unblocked step notifies its holder | Projects 1–8 |
| D9 | Assistant: question answered from real rows with the rows openable; thin record refused; own record (delivered, owed, standing); compare two companies/fields/periods; draft a job with criteria; suggest suppliers; explain the score; price shown before asking; conversations private | Assistant 1–11 |
| D10 | Assistant decomposes and posts through the Studio's act | Assistant 3 |
| D11 | Prices: per field middle/spread/speed; narrow by field/period/size; open the jobs behind a figure; carry a price into posting; saved view; threshold alert notifies; export | Prices 1–8 |

## E · Money (SCOPE)

| # | Flow | SCOPE |
|---|---|---|
| E1 | Funds held from posting vs when accepted vs not held: each behaves as its terms say | Held funds |
| E2 | Bank transfer: reference → operator confirms → held → both ticks → released less fee → operator confirms into balance → payout requested → recorded | Held funds, Payments |
| E3 | USDC: memo/hash → operator confirms → same road | Crypto |
| E4 | Card (Stripe test keys): says plainly when keys are absent; never a dead button | Payments |
| E5 | Hand back or withdraw after funding → refund owed → operator returns it | Held funds |
| E6 | Dispute split: payee share and remainder to the payer, ledger balanced | Held funds |
| E7 | Invoices: issued at paid, PDF downloads, billed by/to correct, fee invoice | Invoices |
| E8 | Money page: every figure opens its jobs; directions (owed to you / you owe / held / paid / in your bank) agree with the job pages | Money overview |
| E9 | Premium: see plans, buy one (manual rail pending → operator confirms), features unlock, credits granted and spent | Premium |
| E10 | The platform's bank details absent → operator told; payer told plainly | Payments |

## F · Talking, network, societies, notifications, search, help

| # | Flow | SPEC |
|---|---|---|
| F1 | Open a conversation, messages persist, unread counts right, a room per accepted job with both parties | Messages 1–3 |
| F2 | Requests (introduction, job offer, invitation) accepted/declined with the decision written | Messages 4 |
| F3 | Turn a conversation into a priced job in one act | Messages 5 |
| F4 | Contact rule: anyone / worked-with / nobody, enforced at send; held message released when opened up | Messages 6–8 |
| F5 | Attach a file; search messages (own only); mute, archive, report a conversation | Messages 9–11 |
| F6 | Wire: post with record attached, reply, like, quote, offer to fill (reaches poster as a request), edit, delete (replies stay coherent), follow field/topic, report, rate limit | Feed 1–8 |
| F7 | Network: map from real jobs, reach beyond first degree, shortest path, ask an introduction, gaps by field, available for work, filters, export | Network 1–9 |
| F8 | Pair page: every job between two, counts, largest, handed back, whose move, concentration warning, message/start a job, reachable from record/network/job; private to the two | Two companies 1–7 |
| F9 | Societies: browse doors, apply (score, field, invitation, vote, open), know before applying, auto-admit vs queue, refusal with reason, create a room, run it (admit/refuse/remove, hand over), post/reply, room-only jobs, what it produced, leave | Societies 1–14 |
| F10 | Notifications: accept, message, vouch, room invite, unblocked step; one place with unread; email vs product per category; digest; category off; each opens its target | Notifications 1–6 |
| F11 | Search one box: companies, jobs, societies, own messages; grouped and ranked; filters; inside a society; empty says so; never returns what the searcher may not see | Search 1–4 |
| F12 | Help: answers to common faults, reach a person with a reference, report a bug with the error code, see status | Help 1–4 |

## G · Operator, platform, Race, SEO & GEO

| # | Flow | SPEC/SCOPE |
|---|---|---|
| G1 | Faults newest first, match a member's quoted code, clear / mark seen, new-fault alert | Admin 1–2 |
| G2 | Host settings missing named; unreachable database says so (never an empty list) | Admin 3 |
| G3 | Reports and appeals queue with decisions and reasons | Admin 4 |
| G4 | Suspend / restrict / restore a member with a reason they see | Admin 5 |
| G5 | Invite links: make, count, withdraw, which accounts each produced | Admin 6 |
| G6 | Audit log of every operator act with actor and time | Admin 7 |
| G7 | Identity and entity checks queue | SCOPE Verification |
| G8 | Race: leaderboards from real activity, opt in/out | SCOPE Race |
| G9 | SEO & GEO: scan a profile/site, issues found, fixes proposed as bricks/blocks that post to the market | SCOPE SEO & GEO |
| G10 | Every screen: phone width, keyboard only, empty state with one next step, error in words with a way forward, no control the viewer cannot use | What every screen owes |

## Failures found and what was done

| Flow | What failed | Fix | Commit |
|---|---|---|---|
| D1/D2 | New company saw 0 credits in the Studio | read the month's grant before the first metered call | cec8991 |
| D2 | A template cut a multi-trade sentence and dropped half of it | `strays()` sends such sentences to the model | cec8991 |
| C15 | The money road said "an operator sends it" after release | confirms into the holder's balance; payout sends | cec8991 |
| C15 | No tick per criterion: "0 of 4 met" after both confirmed (SCOPE journey 07, Figure 6) | `criterion_ticks` (0015), `jobs.tickCriterion`, confirm ticks the rest | aec6058 |
| D8 | A project with open jobs read "Blocked" | named by what can move: Open for takers / Under way / Blocked | aec6058 |
| E1–E10 | Tester round E: payee missing on holds funded from posting, funded price editable, no credit top-up on upgrade, split overstated, plan transfer with no account, USDC wallet booked as bank, payout before release confirmed, card promised but absent, refund labelled paid, dispute read "Both confirmed" | see commit message | 2577a84, e2ca598 |
| G1–G10 | Tester round G: upheld appeal left the restriction, NUL in params crashed public pages, suspended/restricted members not told, DB-down page generic, withdrawn invite wording, identity fail without reason, viewers shown dead links, report evidence, fault repeats | fixer G | 2371fdc (merge) |
| B1–B13 | Tester round B: ignored vouch visible to offerer, computed sections hideable, licence confirmer unnamed, >10 MB upload crash, credential identity/file/claims, `/` not public, gates silent, public jobs closed to strangers, score history, titles, raw codes, directory opt-out 404 | fixer B | merge after 2371fdc |
| D1–D11 | Tester round D: assistant could not draft a job, no split/merge, raw money in replies, blocked step accepted silently, held-in projects unlisted, thin pricing, raw markdown, charged refusals, bare codes; trade starters went to the model | fixer D; 999fd6f | a24c13e, 999fd6f |
| A1–A20 | Tester round A: a joined member could not close the account, sessions without place, invite made a new company, bad invite silent, no QR, raw zod text, stuck email change, verify leaks, stale session 404 | fixer A | 21bd01f |
| F1–F12 | Tester round F: archived thread swallowed messages, removed member searched room messages, room job "on the market", requests missing invitations, introductions without the target's yes, network filter relabels, read as a page side effect | fixer F | merge after 21bd01f |
