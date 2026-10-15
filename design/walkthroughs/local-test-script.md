# Local test script — every feature, one by one

For a tester on the local build: http://localhost:3000 after `npm run dev` in one terminal and
`npm run worker` in another (exports, releases, mail and digests run there), with `seed:local`,
`seed:demo` and `seed:features` run. To start over at any point: `npm run reset:local` (drops the
local database, migrates, runs every seed; sign in again afterwards). Each step says what to do and what you should see. Anything
else is a bug: note the page, the sentence you saw, and any `PT-XXXXXX` code.

Accounts, password `correct-horse-battery-staple` for all:

| Account | Who |
|---|---|
| dev-owner@example.test | owner of Dev Co (@devco), identity passed |
| dev-manager@example.test | manager on Dev Co |
| dev-viewer@example.test | viewer on Dev Co (read-only) |
| dev-ops@example.test | operator (`/ops`) |

Sign-in is rate-limited per email (see `src/core/rate.ts`); after many sign-ins the form says "Too many attempts. Try again in N minutes." Signing in once per account and staying signed in avoids it; `npm run reset:local` clears it too.

## 1. Signed out
1. Open `/`. You land on `/enter?to=/`. Open `/welcome`: what Pantara is, how a job travels.
2. Open `/market` signed out: open jobs render; "Disputed" is a state chip; a poster that hides its score shows no score.
3. Open `/directory`: companies with worked-field pills, "wants …" beside them; demo companies only after "Show demo companies", each marked as demo.
4. Open `/promises`, `/help`: both render.

## 2. Join and confirm
1. `/join`: company name, handle, email, password, six answers. You are signed in at once; the top bar says "Confirm your email to act".
2. Try to post a job: refused with "Confirm your email address before acting" and a link to `/verify`.
3. The code is printed in the dev server terminal (mail adapter `console`). Enter a wrong code: counted; the right one: confirmed.
4. Settings → Verification → Start the identity check → the pill says "Started". As dev-ops, `/ops/checks` → record passed → the member's row says "Passed on <date> by …".

## 3. Dev Co's work (dev-owner)
1. `/work`: lists a job in every state. The "Both ticked / Settled" road shows on each job page.
2. Open "Explorer front end": one answered question and one to answer (type an answer → it shows under the question); a counter-offer from Tessellate (Accept or Refuse → the pill changes); an invitation sent to Northwind listed; "Save as draft" is inside the form on `/jobs/new`.
3. Open "Delivered, waiting for your tick": press Confirm → state "Both ticked"; `/money` shows the hold moving to release pending.
4. Open "Accepted, unpaid": the page says "Your move: fund £4,000 so Halide Audits can start"; `/money` → To fund now lists it; press "Fund it · bank transfer details" → the transfer instructions and a reference to quote; once you say it is sent, it sits in Receipts on `/ops/money`.
5. Open "Disputed": the dispute reason, the frozen hold; nothing more to do until the operator decides.
6. Open "Handed back": the reason; `/money` shows the refund pending.
7. Open "Withdrawn": the reason and the link to the re-cut job (the market lens "Re-cut" lists it).
8. Open "Held by Dev Co, hand-on proposed": the hand-on waits for Northwind.
9. `/jobs/new`: Drafts lists "Half-written: docs site"; open it → the title is prefilled. Templates lists "Front-end page, standard terms" → Post now.
10. `/market`: lenses (All open, Closing soon, Newly posted, Fits my record, Highest paid, Re-cut); filter by field → "Save this search" appears; `/market/saved` lists it and the saved job.

## 4. Money (dev-owner)
1. `/money`: five tiles by direction (To fund now, Paid in waiting, Held for you, Received, Paid out), "Available to pay out" with how it is derived, a payout destination, a payout request "Requested". Every signed-in page has a panel at the top ("What can I do here, and what do the words mean?") built from the same guide the assistant uses.
2. Settled → the paid job → invoice `INV-…` and the fee invoice; each opens, and "PDF" downloads a file.
3. The USDC job: instructions name USDC, the address and the memo `PT-<code>-…`.

## 5. Operator money (dev-ops)
1. `/ops/money`: Receipts to confirm (the USDC transfer) → enter a reference → Received → the hold is "Held".
2. Releases to send → reference → Sent to payee → the job is "Settled", invoices issued, the member is told.
3. Refunds to send → reference → Returned to payer.
4. Disputes to decide → Split with a payee share → both parties told; the ledger stays balanced.
5. Payouts → reference, settled → the member's Available drops.
6. Delivered, never funded / waiting on a tick: lists appear when such holds exist.

## 6. Inbox and requests (dev-owner)
1. `/inbox`: counters ("N waiting on you · N unread · N rooms that built themselves"), lenses People / Rooms / Societies; a thread with Northwind, archived (toggle "Archived") with Marrow, muted with Ferro.
2. The thread with Ione: your message is "held" with the sentence that they take messages from nobody right now.
3. `/inbox/requests`: a vouch offered to you (Accept → it lists on your record, the score does not move), the Capital table invitation under "Societies that invited you" (Open and apply → the runners admit you), Halide's offer on your Wire post (Accept → an invitation on the job).
4. Open a job room from the job page ("Open the room with …").

## 7. Societies, network, record
1. `/societies`: Explorer builders (yours): two applicants, your vote cast on one; vote on the other → admitted at two votes. Score seventy: no Apply; the page says your score, the bar and how many points short. Capital table: invitation only.
2. `/network`: lines to every company you accepted a job with, settled counts, reach up to three hops, "Shortest path" to a company, availability on with your note, an introduction you asked Northwind for.
3. `/record/devco`: headline and summary, links, the score with its 90% band and causes, location shown to members only (sign out and look: hidden), the declared licence waiting for confirmation. The credential link is under Settings → Record.
4. `/with/demo-northwind`: the pair page, open to members.

## 8. Wire, projects, Studio, assistant, prices, SEO, plans, help
1. `/wire`: your two posts with a reply, a quote and a like; post a reply; follow a topic; the "following" lens.
2. `/projects` → Explorer v2: two jobs, a dependency (the second is blocked until the first confirms), an invitation out to Tessellate.
3. `/studio` → "Testnet explorer launch": priced rows, one posted; post the rest → a project.
   Cut something new: "Harden and audit our settlement contracts, add an invariant fuzz suite, then deploy to production" → "Based on a written-up trade: audit-and-ship", five rows, each with a phase pill (verify/build/ship), a scope and done criteria the template wrote.
   Cut something no trade covers (with the Claude engine): "A mobile wallet for a Cosmos chain with staking, a fiat on-ramp, a security review and a launch page" → "Cut by the model: <its title>", rows in the same shape; typeCodes only from the registry; takes 20–60 s.
   Cut nonsense: "Write me a limerick about a lighthouse keeper" → refused, no credits spent.
4. `/assistant`: a thread of two answers with sources and the credits each cost; ask "What am I owed?" again → answered from the record.
   On any page press "Ask about this page" (top bar; on a phone under More) → the assistant opens with a card about that screen; ask "what can I do here?" → answered for free with a link back to the screen. "What is the inbox page for?" works from anywhere. Also try: "what is waiting on me", "how do I end a session", "J-<code> status" or "what happens next" from a job page, and "cut: a settlement layer taken to mainnet with an orderbook" (the Studio's 4 credits; the answer links the plan).
5. `/prices`: a saved view "Front end, this year", an alert; figures under the threshold say "thin".
6. `/seo`: a finished scan with findings and three proposed jobs → post one → it lands on the market.
7. `/premium`: Operator plan "Pending payment · starts when the payment is confirmed"; as dev-ops `/ops/money` → record it → the plan is active and caps lift.
8. `/help`: two tickets, one with the operator's answer under it; open a ticket → a reference comes back.

## 9. Roles
1. dev-viewer@: every write control is gone and the page says why; `/ops` is a 404.
2. dev-manager@: can post, accept, message; cannot change roles or hand ownership.

## 10. Operator pages (dev-ops)
1. `/ops`: counts. Note: `/ops/settings` edits the plans for real; if you lower the Standard cap below Dev Co's four open jobs, posting on `/jobs/new` refuses with the cap named until you raise it again or run `npm run reset:local`. `/ops/faults`: two faults (mark seen, clear). `/ops/checks`: Dev Co's entity check started → record passed. `/ops/tickets`: answer the open one → it shows on the member's `/help`. `/ops/reports`: the report taken → decide; the appeal → decide. `/ops/members`: Ione restricted → set active. `/ops/invites`: a link with a cap. `/ops/settings`: plan prices and caps editable; host keys listed. `/ops/platform`: last 24 h, backup, restore drill, queue, schedules.
2. Every operator page passes axe and fits a phone (the journey proves it; check by eye).

## 11. Settings (dev-owner)
1. Timezone and date format change every date on the site at once. Currency changes the figures' currency.
2. Sessions: the current one and any other; end one; "Sign every other device out".
3. People: dev-manager and dev-viewer with roles; change a role; an open invite to dev-colleague@.
4. Links: add and remove. Notifications: per category, email each / digest / off; security cannot be switched off.
5. Build my export → run `npm run worker` → a mail with a link in the terminal → the file downloads.
6. Terms: `/promises` shows the version you accepted.
