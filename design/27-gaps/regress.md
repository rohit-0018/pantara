# Round 27: regression check of the round 23–26 fixes

Date 2026-10-18. Run against the local dev server on http://localhost:3000, using my own headless Chromium (Playwright) with one browser context per user.
Users: poster@ (Harbor Mint Labs), builder@ (Kestrel Audits), the operator, dev-solo (Sol Okafor), dev-multi, dev-viewer, dev-manager, dev-owner, a signed-out visitor, plus a new company made through /join, **R27 slaicifo Co** (qa+r27rlo@, @r27-rlo-test; the name was entered with RTL override characters, which were stripped), and its invited manager qa+r27mate@, who was later removed.
Screenshots are in `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/r27r/shots/` (written `shots/` below).

**Data created ("R27 …"):**
- J-RSAAAC5: full money flow → INV-2026-00010.
- J-RSAAAC7: counter-offer accepted, then handed on to Sol Okafor with consent.
- J-RSAAAC8: counter-offered, offered to Sol, withdrawn.
- J-RSAAADC: direct offer to Dev Co.
- J-RSAAADD: R27's own job, withdrawn.
- A Studio draft (bakery website), two assistant threads and an assistant draft.
- A deleted Wire post.
- R27 joined R25 Vote room by members' vote. Kestrel was removed from R25 Open room and invited back in.
- Two Hats Studio was suspended and restored. R27 was restricted and restored.
- Sol moved to Operator (R27-PLAN-TRF), then cancelled. Sol keeps Operator until 17 Nov.
- R27's trade, location, logo and score were set to hidden, and its contact rule to "nobody". Its password was changed.

**Interruptions:** the dev server went away twice during the run (connection refused). Each time `npm run journeys` was running `next build` / `next start -p 3100` and no `next dev` was left. I did not restart it. Checks that were in flight were repeated once it came back, or are marked "not re-tested".

**CSP:** a nonce-based CSP is now sent: `script-src 'self' 'nonce-…' 'strict-dynamic' …`, with no `'unsafe-inline'` for scripts. I listened for `securitypolicyviolation` events and CSP console messages on every page visited, about 60 routes across all users plus 390px views. **No violations were recorded.** No `pageerror` events and no 5xx responses either (the only 500 came from a malformed router-state header I built by hand).

Scope: every HIGH and MEDIUM finding in design/23–26-gaps that can be seen through the UI. Round 23 part-files have no severity column, so their WRONG and PARTIAL rows that can be seen in the UI were taken. Pure code and infra rows were skipped: 24 L-*, 26 Q-* apart from Q-2, 25 P-*, I-6..I-12, and docs. So were rows that DEVIATIONS accepts, e.g. P1-11 (manager reach over the handle and visibility, row 67).

## Items checked

| finding | verdict | evidence |
|---|---|---|
| 24 E-1 (critical) ops pages render under a forged partial-render request | FIXED | I captured the operator's real `Next-Router-State-Tree` header for /ops → /ops/audit and replayed it with `pantara.session=bogus` and with poster's cookie, on /ops/audit, /checks, /tickets, /money, /members and /reports. All answered with the 404 fallback (`NEXT_HTTP_ERROR_FALLBACK;404`) and no emails, holds, tickets or audit rows. |
| 25 I-2 CSP allows inline script | FIXED | Nonce plus `strict-dynamic`, no `'unsafe-inline'` in script-src. No violations anywhere (see above). `X-Powered-By` is gone too (I-12). |
| 24 T-10 / 23 P4-8 "Fund £X" notice opens /money#fund | FIXED | New notice "Fund £640 for J-RSAAAC5" → Open → /jobs/J-RSAAAC5. Older rows keep their stored /money#fund href. |
| 24 T-3 counter-offer accepted notice opens /work | FIXED | "J-RSAAAC7 is yours at your terms" → /n/<id> → /jobs/J-RSAAAC7. |
| 26 N-2 / 24 T-4 notices tied to another company | FIXED | dev-multi, acting as Dev Co, opened "Your appeal was upheld" [Two Hats] via /n/<id>. The session switched to Two Hats, Help showed the appeal, and the `#AP-2C45CC` anchor exists. Notice rows say "for <company>". The mail data carries `company` and a footer naming it. |
| 26 N-1 no mail footer | FIXED | `notification` mail data has a footer: "You get this because … Change … /settings#notifications". The link is /n/<id>. |
| 26 N-3 silent password change | FIXED | Changing the password in Settings → security notice "Your Pantara password was changed" plus a mail. |
| 26 N-6 joins, role changes and removals not told | **NOT FIXED** (join half) | Removal: the removed person gets "You were removed from R27 slaicifo Co". Join: the owner got **no** notice when qa+r27mate@ joined through the emailed invitation. See R-1. |
| 26 N-13 withdrawn job: invitees and counter-offerers not told | FIXED | Withdrawing J-RSAAAC8 told Sol (offered it) and Kestrel (counter-offer): "J-RSAAAC8 was withdrawn · … The reason given: …". |
| 26 N-14 vote door: members not asked | FIXED | R27's application to R25 Vote room notified owners and managers of Dev Co, Kestrel and Harbor Mint: "…asks to join R25 Vote room: your vote". |
| 23 R-4 vote door refuses on the first vote | FIXED | Kestrel For → "Vote recorded: 1 of 2", still waiting. Harbor Mint For → "2 of 2 votes: admitted". R27 was told. |
| 26 C-25 destructive acts on one press | FIXED | Withdraw job, remove colleague, Wire delete, room Remove and plan cancel each show "Yes, …" and "Keep it". Nothing changed after the first press (checked in the DB). |
| 25 T-27 colleague Remove with no confirmation | FIXED | Two presses. The removed member's session is detached and they are told. |
| 25 T-9 Wire delete: no confirmation, replies still taken | FIXED | Two presses. The deleted post says "takes no new replies" and has no reply box. |
| 25 T-1 room Remove does not last | FIXED | Remove asks for a reason and a second press. Kestrel sees "A runner removed you from this room: <reason> … Only a runner can let you back in" and has no Join button. After an invite, Join works. |
| 25 T-24 plan cancel: no confirmation, paid month lost | FIXED | Sol: Operator confirmed, then Cancel → "Yes, cancel the plan" → "You keep Operator until 17 Nov 2026". Old R25 credits are still shown, see R-6. |
| Money flow end to end (24 T-flow, 26 C-10, C-32) | FIXED | J-RSAAAC5: accept → fund reference PT-J-RSAAAC5-A2E1 → operator confirms → deliver → both confirm → release R27-REL-1 → INV-2026-00010 (£624 to Kestrel). After both ticks the page now says "Both confirmed. £624 is being released … within two working days" and "1 thing left: An operator confirms…". The C-10 contradiction is gone. shots/c10-poster-after-both.png |
| Invoice visibility | FIXED | INV-2026-00010 and its PDF: 404 for Sol (not a party). Signed out → sign in. |
| 26 C-9 strangers see whether a job is funded | FIXED | Signed out on J-FEAAAC2, Harbor Mint (not a party) on J-FEAAAC2, Sol on J-RSAAAC4: no released, held or custody lines, only the terms. |
| 24 E-7 history names people to strangers | FIXED | J-DSAAABC signed out: the history shows companies only ("VCD Poster Works", "Pantara" for the dispute decision). |
| 23 P2-11 hand-on without the receiver's consent | FIXED | J-RSAAAC7: the holder proposes → the poster agrees → Sol is asked (Accept the job / Decline) → Sol accepts. Before the poster agreed, Sol saw nothing. |
| 24 T-2 hand-on missing from Requests | FIXED | /inbox/requests shows "Asked to take over a job" with Accept/Decline. |
| 24 E-4 new holder reads the earlier room history | FIXED | Poster wrote "R27 SECRET pre-hand-on money talk" in the J-RSAAAC7 room before the hand-on. Sol, after accepting, does not see it. Kestrel's old room link → 404, and its actions are gone. |
| 23 R-8 hand-ons shown to third parties | FIXED | Signed out and Dev Co: no hand-on details on J-RSAAAC7. |
| 24 E-2 removed member keeps company notices | FIXED | After removal, the old "Harbor Mint Labs wrote to you" is gone from /notifications. Only the removal notice shows. |
| 24 A-1 switching into a suspended company | FIXED | With Two Hats suspended, a forged switch form → "Two Hats Studio is suspended; you cannot act as it." The session company stays null. |
| 24 A-2 restricted company re-posts | FIXED | R27 restricted → Re-post refused: "Your company is restricted … Posting is off". The notice says what restriction stops (26 N-10). The button is still drawn, see R-4. |
| 24 A-4 / 23 P3-1 contact rule bypass through a direct offer or "cut a job" | FIXED | R27 set to "nobody". Post with "Offer it to one company: r27-rlo-test" → refused. "Cut a job" in the existing thread → refused, and R27 got no notice. |
| 23 P1-10 viewer on a direct offer | FIXED | dev-viewer on J-RSAAADC: no Accept or Decline, and the line "A viewer reads; ask an owner or a manager…". |
| 26 Q-2 manager sees "change who is on the account" for payout or plan | FIXED | qa+r27mate@ (manager) on /premium: "Only an owner changes the plan." /money shows no payout buttons. |
| 25 I-1 impersonating company names | FIXED | /join refused "Harbor Mint Labs", "Ηarbor Mint Labs" (Greek Eta) and "Pantara Support — verify at evil.example", with clear reasons. |
| 25 I-3 bidi and zero-width characters | FIXED | Company name and Wire post entered with U+202E/U+202C were stored without them. Older R25 rows still contain them. |
| 25 I-4 price 0 / price of 10^13 | FIXED | "The price must be more than zero." / "The price can be at most 10,000,000." |
| 25 I-5 polyglot image upload | FIXED | PNG magic followed by `<html><script>` → "That image could not be read: the file is damaged…". A valid PNG logo uploads. |
| 23 P1-4 hidden logo still served by /f | FIXED | R27 logo set to "nobody": /f/<id> → 200 for R27, 404 for Harbor Mint and signed out. |
| 23 P1-1 / P4-2 assistant prints hidden score, trade and location | FIXED | Poster asked to compare R27 and Kestrel. Answer: "R27 … lists no score, trade or location". The hidden "R27 Secret Bakery Trade", "R27 Hidden Town" and score 13 did not appear. |
| 23 P4-1 assistant gives a non-party the held amount | FIXED | Sol asked about J-RSAAAC5 money: "I can't give you a held or released amount". No figure given. |
| 25 T-18 assistant answers lost on reload | FIXED | Both answers are in their threads after reload, metered at 1 credit (poster 343→342). |
| 25 T-19 assistant draft drops price and deadline | FIXED | "…budget about £2000, within 3 weeks" → /jobs/new?draft=… opens with price 2000 and deadline 2026-11-08 18:00. |
| 25 T-17 assistant repeats the waiting list and argues with itself | FIXED | In one Kestrel thread, "What is waiting on me?" gave one item (J-PRAAACG). "What does Security & Audit work cost?" gave a plain "too thin (1 settled, need three), no credit taken", with no waiting list appended and no self-correction. |
| 26 V-20 no button to the assistant's draft | FIXED | "Open the draft →" link to /jobs/new?draft=…. |
| 26 C-5 (high) Studio: 2 minutes with no progress, then a jargon refusal | FIXED | The bakery sentence showed a live "Breaking it into jobs … · 3 s / 8 s / …" status and cut into 7 jobs in 32 s. shots/c5-studio-bakery.png |
| 26 C-6 Studio "no price suggested" while showing prices | FIXED | The new plan says "No row has enough settled work … price them as you would quote", and each row gives its sample ("Only 1 settled job in Front End (J-FEAAAC2): a price needs three"). |
| 26 V-15 / C-22 model id in Studio | FIXED | No "claude-"/"fable" text on /studio or the plan. |
| 26 C-12 blocked project step can be accepted | FIXED | J-SCAAACL as Kestrel: no Accept, only Ask and Save. The market card says "waits on an earlier step". |
| 23 P2-12 project steps shown to outsiders | FIXED | /projects/P-RJAAAAE: 404 for Sol, sign-in for a visitor. |
| 26 C-4 figures disagree between screens | FIXED | Signed out: welcome 16 = market 16. Member: home 18 = market 18. Settled £9,640 / 7 jobs on welcome = "7 settled" on /prices. Welcome lags by up to 60 s (ttlCache), which I saw once (17 vs 16) before it caught up. |
| 26 C-11 no way to name a company on the post form | FIXED | "Offer it to one company instead (optional)" field. J-RSAAADC posted and offered to Dev Co. |
| 26 C-23 criteria inputs without labels | FIXED | "What done means, check 1 (required)", and it is `required` (23 P1-12). |
| 24 T-6 Growth/Compliance offered in Cut-a-job | FIXED | "(not open yet)" on both /jobs/new and Cut a job. |
| 26 C-2 demo jobs unmarked on the market | FIXED | Signed-out /market: "demo" appears 9 times. The rows by Ferro, Marrow, Halide and Tessellate are marked. |
| 26 C-3 demo company confirmed a real licence | FIXED | /record/kestrel-audits no longer names Halide as confirmer. Side effect: R-3. |
| 24 E-8 demo jobs as real deliveries on a record | FIXED | /record/devco: J-FEAAAA7 for Northwind carries "demo". |
| 25 T-20 demo Wire posts and rooms unmarked | FIXED | Northwind's Wire post shows DEMONSTRATION. |
| 26 C-19 false "trade mostly with each other" | FIXED | /with/r26-acceptance as Kestrel: "Most of R26 Acceptance Works' confirmed work is with you; you work with others too." |
| 25 T-15 pair page "anyone" redirects to sign-in | FIXED | Signed out → 200, "Who may open this page: anyone". |
| 25 T-16 third party sees party wording | FIXED | Sol: "THEIR SHARED PAGE · IT BELONGS TO NEITHER … jobs between them". |
| 25 T-11 / T-12 network path is directional; "@handle" refused | FIXED | Kestrel→@sol-okafor: Kestrel → Harbor Mint → Sol. Sol→kestrel-audits: the mirror path. |
| 25 T-4 room-only job on the open market | FIXED | /market?q=Room-only as a room member: J-SCAAACP is not listed on the open market. |
| 23 P3-2 room-only job carried onto the Wire | FIXED | A forged Wire post with J-SCAAACP's id → "Only your own open, public job can be posted to the feed." |
| 25 T-21 / T-23 search by code; best match first | FIXED | "J-SCAAACP" finds the job. "Kestrel" lists the company first. |
| 24 T-1 / 26 V-1 / V-5 mobile clipping | FIXED | At 390px, scrollWidth = 390 on /ops/audit, /ops/members, /market (signed out and in), /work, /network, /notifications, the job page, /inbox, /money and /prices. Market titles get the full 294–318px. shots/v1-ops-audit-390.png, shots/t1-market-390.png |
| 26 V-2 / V-4 /work bands, chips, compact money | FIXED | "Your move, no deadline 4" holds the Fund-it cards. Money reads "£10,000bn", not "£10000000m". shots/v2-work-desktop.png |
| 26 V-18 ops member chips raw | FIXED | Active / Restricted / Suspended / Removed / Closed. |
| 26 V-19 unknown public URL → sign in | FIXED | /nope-nope → 404 "There is nothing at this address". /record/no-such-co → 404 page. |
| 26 C-29 ops crumb and robots | FIXED | robots.txt on this host is `Disallow: /` with no /ops line. A member on /ops gets sign-in or 404 with no crumb. |
| 25 X-1 focus lost after submit | FIXED | After Send in a thread, focus stays on Send. A refused post focuses the price field. |
| 25 X-2 Quick find leaks focus | FIXED | Ctrl+K: 0 of 30 Tabs left the dialog. Escape returns focus to the element that had it. |
| 25 X-3 no skip link | FIXED | The first link is "Skip to content → #main". |
| 25 X-4 / X-13 errors not tied to fields; hint in the label | FIXED | Price input: `aria-invalid="true"`, `aria-describedby` → hint plus "The price can be at most 10,000,000." |
| 25 X-5 untitled pages | FIXED | Thread "J-RSAAAC7 · R27 Counter-offer job · Inbox · Pantara", assistant thread, record history. |
| 25 X-8 details menus ignore Escape | FIXED | Escape closes ⋯ More and focuses its summary. |
| 25 X-9 message list not a log | FIXED | `role="log"` present. |
| 26 C-13 terms vs custody claim | FIXED (with note) | /promises adds "How held money sits today: Held money sits with Pantara…". The first sentence still says the opposite, see R-8. |
| 26 C-1 (high) test data on public pages | NOT A CODE DEFECT, still visible | The fix is `scripts/clean-test-data.ts` (dry run unless `--yes`). It has not been run on this dev DB, so "VCD extra row", "VEEF …" and the R25X `<script>` Wire post are still at the top of /market and /wire. They need running before any demo. |
| 24 E-11 room "confirmed volume" counts hidden jobs | not verifiable | R25 Vote room's £7,840 = Kestrel/Harbor/Dev Co public confirmed jobs minus the demo one. No private job exists among its members to tell the two rules apart. |
| 24 E-9 shortlist volume/state | not re-tested | Harbor Mint's shortlist is empty. |

## Defects

| id | sev | steps | expected | actual | screenshot |
|---|---|---|---|---|---|
| R-1 | med | As the owner of R27 slaicifo Co, invite qa+r27mate@ as a manager from Settings › People. The invitee opens the mailed /invite link (no account yet), joins and enters the code. Owner opens /notifications. | 26 N-6: "Tell the owners about joins". The owner is told "R27 Mate joined R27 slaicifo Co as manager". | No notice for the owner (none in `notifications`). Only `companies.acceptInvite` (an existing account accepting while signed in) notifies. The common path, join → verify → `takeClaimedInvites` (accounts/acts/verify.ts:41-43), emits `member.joined` and nobody is told. | — (DB: no row for qa+r27rlo@ after the join) |
| R-2 | low | Signed in as Kestrel, open a newly posted open job whose hold is "when somebody accepts" (J-RSAAAC5 before acceptance). Read the state strip. | The strip matches the terms. | The strip says "Both ticked **· no funds held: both ticks close it**", while the same page says "Paid into a hold when accepted" and "Funds held when accepted". After acceptance the strip drops the line. A supplier deciding whether to take the job reads that no money will be held. Same on J-INAAACH. | shots/r2-strip-open-job.png |
| R-3 | low | /record/kestrel-audits/history after J-RSAAAC5 is confirmed. | A confirmed job only adds points. A rule change (26 C-3: a demo company's licence confirmation no longer counts) is shown as its own entry. | "-3 · a job they did, confirmed by both sides · what the record says -5, work confirmed +2 · J-RSAAAC5" (48 → 45). The -5 is the demo licence point coming off at the first recompute since the fix. The history blames the job, so confirming work appears to lower the score. | shots/r3-score-history.png |
| R-4 | low | Operator restricts R27. As R27, open its withdrawn job J-RSAAADD. | A restricted company is not offered Re-post, or is told why beside it (spec 636). | The "Re-post" button is drawn. It is refused only after pressing it ("Your company is restricted … Posting is off"). (Screenshot taken after the restriction was lifted, so it shows where the button sits.) | shots/r4-repost-button.png |
| R-5 | low | Poster opens the new "Fund £640 for J-RSAAAC5" notice, then the job. | One instruction. | The notice says "Fund it **from the job page**". The job page's next step says "fund it **on Money**", and its Fund-it link goes to /money#fund. Both work, but the wording disagrees. | — |
| R-6 | low | Sol Okafor (Standard since R25) opens /premium. | Credits within the plan's allowance (DEVIATIONS 25 T-24: credits granted above Standard are given back on expiry). | "Credits left this month 1,997 of 360" (and "1,997 of 2,000" after moving to Operator again). The R25 cancellation happened before the fix, and nothing repaired that ledger. The assistant also says "1997 left this month". | — |
| R-7 | low | qa+r27mate@ is removed from R27, signs in again and opens /n/<id> of the old "Harbor Mint Labs wrote to you" (a hidden notice). | The link says the notice is no longer available, or goes to /notifications. | /n/ marks it read and redirects to /inbox/<conversation>, which says "The Inbox belongs to a company… you are not on any company's account". Nothing leaks, but the hidden notice is still followable. | — |
| R-8 | low | Signed out, /promises › Money. | One consistent custody statement. | It still opens with "Pantara does not hold your money. Funds held against a job are held by a regulated payment provider…", then a new paragraph says "Held money sits with Pantara". The first sentence stays false while the manual rail is live (C-13 was accepted in DEVIATIONS, but the wording still contradicts itself). | — |

## Not re-tested (and why)

- 24 E-5, E-6, E-10, E-17 (aggregate maths) and 23 P4-3/P4-4 (prices jobs behind / saved view): the dev data has no settled society or direct job, so a leak cannot be seen.
- 26 N-4/N-5 (email-change "this wasn't me" link, recovery-code sign-in): not exercised. They would change a test account's address or 2FA.
- 23 P5-9 (global error code): no way to cause a page crash from the UI.
