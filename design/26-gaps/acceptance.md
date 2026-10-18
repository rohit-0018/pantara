# Round 26: client acceptance pass

Date 2026-10-18. I tested as the client would, against `design/23-gaps/spec.txt` (the SPEC) and the scope document (SCOPE), on the local dev server at http://localhost:3000. I used my own headless Chromium (Playwright) with a separate browser context for each user. Anything already recorded in `design/DEVIATIONS.md` was not counted as a failure.

Screenshots are in `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/r26c/shots/` (written `shots/` below). Spec line numbers refer to `design/23-gaps/spec.txt`.

**Users:** a signed-out visitor; a new company made through /join, **R26 Acceptance Works** (qa+r26c1@pantara.test, @r26-acceptance, password reset during the test); poster@ (Harbor Mint Labs); builder@ (Kestrel Audits); dev-solo (Sol Okafor); dev-viewer; dev-multi; the operator.

**Data created ("R26 …"):**
- J-FEAAAC2. Posted by R26, accepted by Kestrel, funded, delivered, confirmed by both sides, released. Invoice INV-2026-00009.
- J-RSAAAC3. Posted by Harbor Mint, edited, then withdrawn. Re-posted as J-RSAAAC4, which got a counter-offer that was accepted, then was handed back.
- A draft, a Wire post, a question, a held message (since released), a support ticket S-00004, and an identity check request for R26.
- A credential link for Harbor Mint.
- A vouch from Sol to Kestrel (confirmed, then withdrawn).
- A colleague invitation (withdrawn).
- An assistant thread for Kestrel.

## First impression (signed-out visitor to first payment)

The core journey works end to end, and I could not break it:

1. **Join.** Sign up, then confirm the emailed code.
2. **Post.** Four short steps, and a live preview of the card.
3. **Accept.** One press from the market list.
4. **Fund.** A bank reference, then the operator confirms it arrived.
5. **Deliver, then confirm.** Two ticks.
6. **Release and invoice.** A PDF downloads.

The wording at each step says whose move it is, and the money page adds up correctly (£1,200, less 2.5%, is £1,170).

Three things undo that good impression in a demo:

- **Test data is everywhere, including signed out.** It shows up on the landing page counts, on the public market and directory, and on the Wire (C-1).
- **Headline numbers disagree between screens** (C-4).
- **The Studio, our "describe what you need" feature, takes two minutes to refuse an ordinary business request** (C-5).

The job page also gives a first-time business user far more than they can take in (C-10).

## Verdicts by section

| § | Section | Verdict | Failing promises |
|---|---|---|---|
| 1 | Account and access | Accept with notes | C-16, C-17, C-28 |
| 2 | People inside a company | Accept with notes | C-31 |
| 3 | A company record | Accept with notes | C-3, C-8, C-27 |
| 4 | How a record looks to other people | Accept with notes | C-7 |
| 5 | Vouches | Accept with notes | C-18 |
| 6 | Posting work | Accept with notes | C-11, C-23, C-25 |
| 7 | The Studio | **Reject** | C-5, C-6, C-22 |
| 8 | The market | Accept with notes | C-2, C-12, C-24 |
| 9 | Finding a company | Accept with notes | C-2 (demo companies are marked here, but demo jobs are not) |
| 10 | A job | Accept with notes | C-7, C-9, C-10 |
| 11 | The work list | Accept with notes | C-20, C-21 |
| 12 | Projects | Accept with notes | C-12 |
| 13 | Societies | Accept with notes | Not retested in depth. The directory shows doors, gauges and reasons correctly; test rooms are listed (C-1) |
| 14 | Messages | Accept | — |
| 15 | The feed | Accept with notes | C-1 |
| 16 | The network | Accept with notes | C-18 (Sol shows twice on the map list) |
| 17 | Two companies together | Accept with notes | C-19 |
| 18 | The assistant | Accept with notes | C-26 |
| 19 | Prices and market data | Accept with notes | C-4 |
| 20 | Notifications | Accept | — |
| 21 | Search | Accept | — |
| 22 | Administration | Accept with notes | C-29 |
| 23 | Security and access control | Accept with notes | C-9, C-29 |
| 24 | The platform underneath | **Reject** | C-1, C-2, C-3 |
| 25 | Settings | Accept with notes | C-14, C-15, C-16 |
| 26 | Signed out | Accept with notes | C-1, C-4, C-24, C-30 |
| 27 | What every screen owes | Accept with notes | C-10, C-23, C-25 |
| 28 | Help and support | Accept | — |
| 29 | Terms and consent | Accept with notes | C-13 |

**Counts:** 29 sections. 4 Accept, 23 Accept with notes, 2 Reject. 32 findings: 2 high, 11 medium, 19 low.

### What passed, briefly

- **Account:** join, verify (a wrong code shows the tries left, and "Typed the address wrong?" works), the sign-in refusal does not say whether the account exists, the rate limit tells you when to try again, a reset signs out other devices (checked: the old session was sent to /enter), the export downloads a JSON file, and the close-account page says exactly what is deleted and what is kept.
- **Company roles:** a viewer gets no controls and a sentence saying why. Switching company works.
- **Records:** the record, score history, credential link (works signed out, with a PDF form), previews as public, member and counterparty, and pin and hide on your own record.
- **Vouches:** offer, invisible until confirmed, one request in the inbox, confirm, dotted line on the network, duplicate refused, withdraw.
- **Posting:** draft, edit with history ("£400 → £450"), withdraw with a reason, re-post, question, counter-offer, accept the counter, hand back with a reason.
- **Messages:** a message to a company that accepts "nobody" was held, then released when they opened up. Attachments and message search work.
- **Search:** grouped results, finds a job by its code, and the empty result says so plainly.
- **Help and gates:** a help ticket comes back with reference S-00004. Gates say what signing in would give you and return you to the page afterwards. Members get a 404 on /ops. Pages fit a phone screen (390 px, no sideways scrolling).

## Findings

| id | sev | section | steps | spec (brief) | what I saw | screenshot |
|---|---|---|---|---|---|---|
| C-1 | high | Platform · Signed out · Feed | Signed out, open /market, /directory and /welcome. As any member, open /wire. | "Every figure shown to a stranger is real, or is labelled as a demonstration" (625). Pages "say plainly when [they are] empty" (563). | The public market leads with "R24 Mainnet release pipeline…", "VCD extra row", "VEEF pending edit 500" and "The mark, the palette and the type (part 2)". The directory's first entry is "VEEF Co 2 · Delivered lately: VEEF none 300 · VEEF usdc 200". The top Wire post is the literal XSS probe `R25X <img src=x onerror=alert(1)>…<script>alert(3)</script> javascript:alert(5)`. The landing page's "13 jobs open / £7,000 settled" counts these. The ops ticket queue holds "R25X subjBcc: victim@example.test". A client sees a test bench, not a product. | shots/01-anon-market.png, shots/01-anon-directory.png, shots/47-wire.png |
| C-2 | med | Market · Platform | Signed out, /market, the "In brief · 8 more" rows. | "Anything drawn from the generated dataset is labelled as a demonstration on every screen it appears" (577). | Jobs by Ferro Capital, Marrow Legal, Northwind, Halide and Tessellate (all demo companies) carry no "demo" mark. The text "demo" appears 0 times on /market. The directory marks the same companies DEMONSTRATION. The 2026-10-18 note says the market marks demo jobs. | shots/01-anon-market.png |
| C-3 | med | Company record · Platform | Signed out, /record/kestrel-audits › Attached. | Demo rows labelled (577). A licence is "confirmed by somebody other than themselves" (61). | A real company's licence, AUDIT-FIRM AF-2026-0417, reads "confirmed by Halide Owner of Halide Audits on 17 Oct 2026". Halide is a demo company with no demo mark on this record, and that confirmation adds 5 points to Kestrel's real public score. | shots/25-record-kestrel-anon.png |
| C-4 | med | Signed out · Home · Prices | Compare /welcome, home after joining, /market, /prices. | "Name every figure's source" (637). "Every figure is computed from real settled jobs" (470). | Open jobs: welcome **13**, home **15**, signed-out market **20**, member market **25**. Settled: welcome "£7,000 from 3 jobs", prices "6 settled, £9,000". On /prices, the headline says "£500 median for Research & Data", while the alert on the same page says "Research & Data median … now £650". Nothing explains the differences. | shots/00-welcome.png, shots/04-after-verify.png, shots/41-prices.png |
| C-5 | high | Studio | As Harbor Mint, /studio, "We run a chain of three bakeries and need a new website with online ordering and a loyalty scheme", then Cut it into jobs. | "Take a plain-sentence description of what a company needs" (170). "Refuse plainly…" (181). | About **120 s** with no progress indicator, then: "…the registry has no types for the ordering backend… so it cannot be cut here. 5 trades have been written up: A settlement or exchange layer, taken to mainnet · … A token, from schedule to launch". The refusal is honest, but the wait and the jargon ("registry", "types", "cut") would end a demo. Only the 12 crypto fields are seeded (that part is a logged deviation; the wait and the wording are not). | shots/34-studio-bakery.png |
| C-6 | med | Studio | Open the saved Studio draft "An existing codebase reviewed and put into production". | "Price each job from what that kind of work has actually settled at…, and say so" (172). "The page names the sample" (187). | Every row says "No settled job of this type or in Security & Audit yet, so no price is suggested", yet the rows carry £6,200, £9,500 and £2,400, and /prices shows a settled Security & Audit job (£4,800). Both statements cannot be true. "Weeks: too few settled jobs to say." | shots/35-studio-plan.png |
| C-7 | med | A job · Record (wording) | Read J-FEAAAC2 as the poster, then Kestrel's record wall. | Understandable without explanation (brief). "who counter-signed it" (55). | "Held" means two things side by side: "held by Kestrel Audits" (the company doing the job) next to "held money" and "Hold: £1,200". A business reader takes "held by Kestrel" to mean Kestrel has the money. On the record wall, each delivery reads "accepted by R26 Acceptance Works · counter-signed by R26 Acceptance Works", but R26 *posted* it and Kestrel accepted it. The section is headed "Who accepted it". | shots/11-poster-job-taken.png, shots/25-record-kestrel-anon.png |
| C-8 | med | Company record | /record/kestrel-audits "How the score is made". Harbor Mint's record next to its credential link. | "The public 0–100 score with every component broken out" (56). | The record adds up "34 said about themselves + 14 confirmed by others", but the 34 includes the confirmed email and the person check (14 points), which other people verified. Harbor Mint's record says "29 said about themselves". Its credential says "15 of the points rest on what the company says about itself". The same company gets two different self-claimed figures. | shots/25-record-kestrel-anon.png, shots/27-record-preview.png, shots/26-credential-anon.png |
| C-9 | med | Security · A job | Signed out, open /jobs/J-FEAAAC2. As Sol (not a party), open /jobs/J-RSAAAC4. | DEVIATIONS 2026-10-17: whether a job is funded "is shown to the two sides only". "Money is the two sides' business" (privacy). | A stranger reads "Settled: £1,200 released to Kestrel Audits" and the custody block. A third party reads "Handed back… No money was held." | shots/54-phone-job.png |
| C-10 | med | A job · Every screen | J-FEAAAC2 as the poster, after both sides confirmed. | "Show a meaningful … state" (632). "Never print a confirmation for something it did not write" (635). | One job page is about 4,500 px tall on a phone, and the lifecycle appears six times: the state strip, "5 things left", "What counts as done", "Where the money is", "What happened, and when", and "History". After both ticks it says "1 thing left before this pays" while every line under it reads "done". It shows "RELEASED £1,170" next to "Hold: £1,200 · release pending" and "CUSTODY … £1,200 released". A first-time user cannot tell whether they have paid. | shots/17-poster-confirmed.png |
| C-11 | med | Posting work | /jobs/new. Choose "Members only". Look for a way to name a company. | "Invite a specific company to a job directly instead of posting it openly" (149). DEVIATIONS: "a direct invitation written in the same post (`inviteCompanyId`)". | The form has no field for naming a company. "Offer it to one company" appears only on the job page after posting, by which time the job is already on the market ("It is on the market now"). | shots/06-jobs-new-filled.png, shots/07-job-posted.png |
| C-12 | med | Projects · Market | /projects/P-RJAAAAE as Harbor Mint. Then /market. | "See which jobs are blocked…" (287). Dependencies (297). | J-SCAAACL is "Blocked · waits on an earlier job" in the project, but on the market it is an ordinary Open card with Accept. J-SCAAACK is Taken by Kestrel while blocked. A supplier can take a step that cannot start. | shots/51-project.png, shots/01-anon-market.png |
| C-13 | med | Terms | Signed out, /promises › Money. | "See what the platform does with their data, in plain words" (660). | The terms say "Pantara does not hold your money. Funds held against a job are held by a regulated payment provider". Every bank-transfer job says "it sits with Pantara until it is released or returned". The terms are a logged draft, but this sentence is a trust claim that the product itself contradicts. | shots/01-anon-promises.png |
| C-14 | low | Settings | Settings › Account › Currency. | "Set their timezone, their currency and their date format, and have every screen obey them" (596, 605). | The currency is only the default for new posts: "Every figure… stays in its job's own currency; nothing is converted." This is not in DEVIATIONS. | shots/20-settings.png |
| C-15 | low | Settings | Set the date format to yyyy-MM-dd and the timezone to Asia/Kolkata. Open the invoice. | "have every screen obey them" (596). | Job, work and record pages switch to 2026-10-18. The invoice page still says "18 October 2026". | shots/19-invoice.png |
| C-16 | low | Settings · Account | Settings › Sign-in and devices. | "see when and where each began" (594). | All 20 sessions read "Chrome on Linux · place not recorded". | shots/20-settings.png |
| C-17 | low | Account | Harbor Mint › Settings › Verification. | "a dated row naming who checked it" (11, 24). | The member sees "Passed on 17 Oct 2026 by Pantara". The ops page names the staff member (dev-ops@…), but the member never sees who checked them. | — |
| C-18 | low | Vouches · Network | Sol vouches for Kestrel. Kestrel confirms. Sol reopens Kestrel's record. | A vouch is "two companies both stating they have worked together" (115). "Withdraw a vouch at any time" (126). | Kestrel's record still shows "Offer a vouch"; only pressing it says "You already vouch". Withdraw exists only on your own record. Kestrel lists "Vouched for them: Sol" while Sol lists "Vouched for: Kestrel", which reads as one-way. Kestrel's network map lists Sol twice. | shots/29-vouch-offered.png, shots/30-network.png |
| C-19 | low | Two companies | /with/r26-acceptance as Kestrel, after one job. | "a warning where the two trade mostly with each other" (415). | "17% of Kestrel Audits' confirmed volume is with R26…; 100% of theirs is with you. **The two trade mostly with each other and little else.**" That is false for Kestrel. Every new company's first job will trigger it. | shots/56-pair.png |
| C-20 | low | Work list | Kestrel /work right after accepting J-FEAAAC2 (due in 13 days). | "See what is overdue, and what is due next" (269). | "NEXT UP" is J-PRAAACG, which has no deadline. The job with a deadline sits under "Later". | shots/10-builder-work.png |
| C-21 | low | Work list · Plans | /work cap box. Also seen on /societies/new in round 25. | Consistent names. | "A bigger plan lifts it: Premium." No plan is called Premium (the plans are Standard, Operator and House). | shots/10-builder-work.png |
| C-22 | low | Studio | /studio › Your cuts. | Plain words for members. | The cut is labelled "· claude-fable-5-1", an internal model id. | shots/33-studio.png |
| C-23 | low | Posting · Every screen | /jobs/new, the "What done means" inputs. | "readable by a screen reader" (631). | The criteria inputs have no label (empty `labels`), only the numbers "1" and "2". | shots/05-jobs-new.png |
| C-24 | low | Market · Signed out | Signed out, /market, J-DSAAAA3. | Finished public copy. | "Sample job on this local build, to try the feature with." | shots/01-anon-market.png |
| C-25 | low | Every screen | Withdraw a posted job. Withdraw a vouch. Withdraw a colleague invitation. | "Destructive acts ask first" (2026-10-18 decision 8). | All three act on one press, with no "Keep it" step. | shots/32-withdrawn-repost.png |
| C-26 | low | Assistant · Money | Kestrel asks "What am I owed, and what have I delivered?". | "what they are owed" (436). | "You are owed £900" for J-PRAAACG, which Kestrel has not delivered ("Waiting on you: your delivery"). /money says the same. The answer is otherwise accurate and cites its rows. | shots/43-assistant-answer.png, shots/18-builder-money.png |
| C-27 | low | Company record | /record/kestrel-audits/history. | "each point traceable to the event that earned it" (56). DEVIATIONS: "the history names the event behind each change". | Entries read "+5 a job both sides confirmed" without naming the job. | shots/25-record-kestrel-anon.png |
| C-28 | low | Account | Settings › Export. | "Export everything the platform holds about them" (16). | It is stated plainly, but jobs, offers and company rows are left out ("stay with the company"). | — |
| C-29 | low | Administration · Security | Open /ops as a member. Read the production branch of robots.txt. | "at an address ordinary members are never shown" (523). | Members get a 404, but the header crumb above it reads "Operator overview". The production robots.txt lists `Disallow: /ops`, which tells the world the address. The faults list also still holds today's uncleared `column me.joined_at does not exist` crashes on /money and an invoice. | shots/46-member-ops.png, shots/49-ops-faults.png |
| C-30 | low | Signed out | /welcome at 1366 px. | "Read what Pantara is" (612). | The right half of the hero is empty. The field tiles use jargon a business visitor will not follow ("Introductions: Priced, with a consenting subject"; "Capital: Investment settled through the same object as work"). | shots/00-welcome.png |
| C-31 | low | People | dev-multi (owner of Two Hats, manager of Dev Co). | "switch between them without signing out" (40). | It works, but only from Settings › Company. The header has no company switcher; the line "You are in … · owner" is the only sign of which company you are acting as. | — |
| C-32 | low | Money (SCOPE "get paid") | Follow J-FEAAAC2 to the payee's balance. | SCOPE journey 08: "Held funds released, fee taken". | The money moved only after three operator steps (confirm the transfer arrived, confirm the release, and later record the payout). The payee is told "Released" while the operator step is still pending, and no expected time is given. The manual rail is a logged deviation; the missing expectation-setting is not. | shots/14-ops-money.png, shots/18-builder-money.png |

## Top 10 that would embarrass us in a client demo

1. **C-1: Test junk on the public pages.** The signed-out market, directory and Wire show "VCD extra row", "VEEF none 300", "R24/R25 …" and a raw `<script>alert(3)</script>` post at the top of the Wire.
2. **C-5: The Studio takes two minutes, then refuses a bakery website** in jargon ("the registry has no types"), and offers only five crypto trades.
3. **C-4: The same figure differs between screens.** Open jobs read 13, 15, 20 or 25 depending on the screen. Settled reads £7,000 on one and £9,000 on another. The Research median is £500 in the headline and £650 in the alert on the same page.
4. **C-10: Overloaded job page with a contradictory ending.** It says "1 thing left" with everything done, and "Released £1,170" next to "release pending".
5. **C-7: "Held by Kestrel" next to "held money"**, and the record wall says the poster "accepted" its own job.
6. **C-2 and C-3: Demo data not labelled.** Demo jobs carry no mark on the market, and a demo company confirmed a real company's licence, which moved its real score.
7. **C-6: The Studio says "no settled job, no price suggested" while showing prices**, and while /prices shows settled work in that field.
8. **C-13: Contradictory custody claim.** The terms say "Pantara does not hold your money"; the job page says bank-transfer money "sits with Pantara".
9. **C-12: A blocked project step can be accepted from the market.**
10. **C-19: False concentration warning.** Every new company's first job flags "the two trade mostly with each other" against an established supplier.

Close behind: C-8 (two different "self-claimed" score figures), C-9 (strangers see whether a job was funded), and C-11 (no way to invite a company instead of posting openly).
