# Round 24 — tester pass

Date 2026-10-18. Run against the local dev server on http://localhost:3000 with a headless Chromium (Playwright). Each user had a separate browser context: poster@ (Harbor Mint Labs), builder@ (Kestrel Audits), the operator, dev-solo (Sol Okafor), dev-owner (Dev Co), dev-new (New Co), dev-multi (Two Hats Studio / Dev Co), plus a logged-out context.
Screenshots are in `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/r24/shots/` (written `shots/` below). Downloads are in `.../r24/dl/`.

Data created: J-PRAAACE (full money flow, INV-2026-00008), J-PRAAACF (counter-offer, then handed on to Sol Okafor), J-PRAAACG (funded; counter-offer refused; two hand-ons withdrawn), J-INAAACH (single Studio row), P-RJAAAAE (Studio project: J-SCAAACJ/K/L, J-INAAACM, which also took in J-INAAACH), J-PRAAACN (cut from a conversation). New Co was suspended and then restored. Two Hats Studio was suspended, appealed, and the appeal upheld. Sol Okafor's contact rule was changed and then set back to `anyone`.

Note: the dev server on :3000 stopped answering for about 6 minutes around 05:22 (connection refused; another process was running `next start -p 3100`). It came back without my touching it. The HMR WebSocket console errors from that window are left out below.

## Defects

| id | sev | flow | steps | expected | actual | screenshot |
|---|---|---|---|---|---|---|
| T-1 | med | 8 Mobile | Open /market at 390px wide and scroll to "In brief · 10 more on this page". | The job titles can be read, wrapped onto more lines if needed. | Each title is cut to about 8 characters ("Landin…", "Member…", "Explor…", "Entity …"). The row keeps the field chip, the state pill, the due date and the price on one line, which leaves the `truncate flex-1` title link only 53–69px. All 10 rows are affected. | shots/m390-market-clip.png |
| T-2 | med | 3 Hand-on | The holder proposes handing J-PRAAACF to sol-okafor and the poster agrees. Sign in as Sol, open /inbox, then press "Requests". | The Requests page lists the hand-on request that the inbox counts. | /inbox says "1 request waiting on you" and shows the "Asked to take over a job" card with Accept/Decline. /inbox/requests says "Nothing waiting" (it shows vouches, introductions and job offers, but not hand-ons). | shots/f3-receiver-inbox.png, shots/f3-receiver-requests.png |
| T-3 | low | 6 Notifications | The builder counter-offers on J-PRAAACF and the poster accepts the terms. As the builder, open /notifications and open "J-PRAAACF is yours at your terms". | It opens /jobs/J-PRAAACF. | It opens /work, a general list. The link stays `/work` after it has been read. Every other job notification checked links to its job page. | shots/f6-counter-notif-to-work.png |
| T-4 | low | 6/7 Notifications, Help | dev-multi belongs to Dev Co (active company) and Two Hats Studio. The operator suspends Two Hats, dev-multi appeals from Help, and the operator upholds the appeal. dev-multi, still acting as Dev Co, opens the notification "Your appeal was upheld". | It shows the appeal and its outcome, switching company if needed. | It goes to /help#AP-2C45CC, which has no such anchor. The Help page acting as Dev Co no longer lists the Two Hats appeal, so the outcome cannot be seen there. It only appears after a manual "Switch company" to Two Hats. | shots/f7-help-anchor-AP-missing.png, shots/f7-help-as-twohats.png |
| T-5 | low | 7 Help | Suspend a company (New Co or Two Hats) and open /help as its owner. Look at "Appeal a decision". | The hint matches the page. | Under "Report it is about, if any" the hint says "Press Appeal it beside the decision above to fill this in." The page has no decision row and no "Appeal it" button for a suspension. | shots/f7-help-full.png |
| T-6 | low | 5 Messages | Open a conversation and expand "Cut a job from this". Look at the Field select. Choose Growth and post. | Fields that are not open are marked "(not open yet)" or left out, as on /jobs/new. | Growth and Compliance appear as normal choices. Picking one is refused only after submitting: "That field is not open for posting yet." | shots/f5-cut-growth.png |
| T-7 | low | 5 Messages | Cut J-PRAAACN from the conversation with Kestrel Audits. The job is offered to Kestrel directly. Open the job as the poster. | The next-step line says it is offered to Kestrel Audits and waiting on them. | The hero says "Waiting for a company to accept. Nothing to do unless you want to offer it to one company below." Further down, "Offer it to one company" already shows "Kestrel Audits · Sent". | shots/f5-cut-job-hero.png |
| T-8 | low | 5 Messages | After a cut, open "Cut a job from this" again in the same thread. | "The terms agreed" is filled from the last human message. | It is filled with the system message "Posted as job J-PRAAACN and offered to you directly: /jobs/J-PRAAACN". | shots/f5-thread-after-cut.png |
| T-9 | low | 1 CSV | Download Export CSV from /work and from /network (either side). | Money columns have the same machine-readable format. | work.csv `price` is a formatted string ("£4,800", "£1,200") next to a separate `currency` column. network.csv uses plain decimals ("6000.00"). | dl/poster-work-pantara-work-2026-10-18.csv, dl/poster-network-pantara-network-2026-10-18.csv |
| T-10 | low | 6 Notifications | After J-PRAAACF is funded, the poster opens the older "Fund £1,350 for J-PRAAACF" notification. | It opens the job, or says it is already funded. | It opens /money#fund, whose "You owe" list no longer includes J-PRAAACF. Nothing points to the job. | shots/f6-money-fund-anchor.png |

## Flows that passed

1. **Post → accept → money**
   - Posting without a "done" criterion is blocked (required `criteria` input). With a criterion, J-PRAAACE posts and is on the market.
   - The builder accepts. The poster presses "Fund it · bank transfer details" and gets the quote PT-J-PRAAACE-A6C7 and test bank details. The operator's "Confirm it arrived" shows "£1,200 recorded as held".
   - The builder marks it delivered and confirms, and the poster confirms ("Both ticked"). The operator's "Confirm the release" with reference TRF-R24-A leads to Settled and INV-2026-00008 (£1,170 to the holder after the £30 fee, fee invoice INV-F-2026-00008).
   - "Download the PDF" on the invoice page downloads a valid one-page PDF (`%PDF-1.3`) for both the poster and the builder. The per-row "PDF" links in Money › Invoices download valid PDFs, including the fee invoice.
   - The invoice PDF and page return 404 to an unrelated company.
   - Export CSV on /work and /network downloads text/csv for both sides.
2. **Counter-offer**
   - The builder proposes £1,350 against £1,000. Both sides see it under Counter-offers. The poster's "Accept these terms" makes the builder the holder at £1,350, and Terms says "moved".
   - On funded J-PRAAACG, the counter form is no longer drawn. Submitting a form left open from before (as a third company, and as the holder) is refused with "This job is no longer open to offers."
3. **Hand-on**
   - Propose, poster Agree, receiver Accept: the receiver sees Accept/Decline in the /inbox card and on the job page. After accepting, the holder is Sol Okafor.
   - The old holder loses their actions, the job leaves their /work, and the job room returns 404 to them. Notifications reach all three sides and deep-link to the job.
   - A second proposal while one is pending is refused ("A hand-on is already waiting…").
   - Withdraw by the holder works. "Withdraw my agreement" by the poster works. A stale Accept after the withdrawal is refused ("That hand-on was already withdrawn.").
   - Hand-on and counter-offer details are hidden from logged-out visitors and from unrelated companies.
4. **Studio**
   - Decompose produces 5 rows with dependencies. Prices and titles can be edited and saved.
   - Posting one row (#4) creates J-INAAACH with no project ("stands alone"). Posting the other 4 creates project P-RJAAAAE with dependencies.
   - The project page, seen as the holder of step 1, marks it "yours". Accepting a blocked step works and explains that the work cannot start yet.
5. **Messages**
   - /inbox?with=… opens a thread and sending works. "Cut a job from this" posts J-PRAAACN and offers it directly; the builder gets the request.
   - Contact rule `nobody` holds the message, and so does `worked_with` (confirmed jobs only). The recipient sees nothing until they open up, then gets "A held message reached you".
   - Inbox paging: "← Latest" keeps the kind filter. Thread paging: "Back to the newest" appears with `?before=`.
   - "Older messages" needs more than 500 messages, which the 120/hour send limit makes impractical through the UI. Not exercised.
6. **Notifications**
   - Every unread and read notification for the poster, builder, Sol and dev-multi opens a 200 page with no "not found". Job notifications open /jobs/<code>, settled ones open the invoice, messages open the thread, and sign-ins open /settings#sessions.
   - Exceptions are T-3, T-4 and T-10.
7. **Help, suspension and appeal**
   - The operator suspends New Co. The owner sees a banner with the reason. The appeal is refused because the email is unconfirmed, with a clear message, so New Co was restored.
   - The operator suspends Two Hats Studio. The appeal is filed from Help ("in the queue") and the operator upholds it in /ops/reports. The company is Active again and both notifications arrive. Help (acting as Two Hats) shows "Appeal upheld: the decision is reversed".
8. **Mobile 390px**
   - /welcome, /market, the job page, /money, /money?tab=invoices, the invoice page, /inbox, the thread, /studio, the Studio plan, the project page and /notifications have no horizontal scroll (scrollWidth equals 390). No overlapping or cut-off buttons were found.
   - The only problem is T-1. Inbox list previews truncate by design.
9. **Errors**
   - No `pageerror` and no response ≥500 anywhere in the session.
   - React "attributes didn't match" hydration warnings were logged a few times (job page, /inbox, /money#fund, /help). They did not come back when I reloaded or repeated the same navigations, so they are not listed as defects.

## Observations, not filed

- Posting the rest of a Studio plan pulled the earlier single-row job J-INAAACH into the new project, because #5 depends on it. The project says "from 5 jobs" while the post message said "Posted 4 jobs".
- Money › Invoices hides the per-row "PDF" link below md width (`hidden md:inline`). On a phone the PDF can only be reached from the invoice page.
