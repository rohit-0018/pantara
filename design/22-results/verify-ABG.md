# 22 · Verification of groups A, B and G (after the fixes)

Walked 2026-10-17 against local http://localhost:3000. I used headless Playwright with one browser context per person, and read-only psql.
`SP` = `/tmp/claude-1000/-home-rohitp-Downloads-Telegram-Desktop-pantara-handover/8e94657e-7a4b-4e53-9194-23904191e7c0/scratchpad/verify/ABG`. Scripts are `SP/*.mjs` and screenshots are `SP/shots/`.

Accounts I made through Join (password `correct-horse-battery-staple`):

| Email | Company | Notes |
|---|---|---|
| vabg-1@pantara.test | Vabg 1 (individual) | Closing is scheduled (A-MUST1) |
| vabg-2@pantara.test | Vabg 2 Co | Closing is scheduled (A-MUST1) |
| vabg-3@pantara.test | Vabg Three Co (Olive Owner) | Invited vabg-4 to vabg-7; withdrew vabg-6 |
| vabg-4@pantara.test | Joined Vabg Three Co as manager from the invite | |
| vabg-5@pantara.test | Vabg Five (individual), and a viewer on Vabg Three Co | |
| vabg-8b@pantara.test | Vabg Eight Co | Corrected the address from vabg-8. A 2FA setup was started but not confirmed |
| vabg-9@pantara.test | Vabg Nine Co | Unverified |
| vabg-11@pantara.test | Vabg Eleven Survey Ltd (`vabg-eleven`) | Has a licence and view counts on |
| vabg-12@pantara.test | Vabg Twelve Audit Ltd (`vabg-twelve`) | Identity check passed. It was restricted, then restored by an upheld appeal |
| vabg-13@pantara.test | Vabg Thirteen Ltd (`vabg-thirteen`) | Suspended twice and restored twice; now active |

As `dev-ops@example.test` I took these operator actions, all on items I created: I made and withdrew invite link `M_YI9PCDjJRT`, passed vabg-12's identity check, decided report RP-31D4E5 (upheld), upheld its appeal, and suspended and restored vabg-thirteen.

| ref | verdict | evidence | for broken: cause file:line |
|---|---|---|---|
| A-MUST1 (A17, close account) | VERIFIED | vabg-1 (Just me) and vabg-2 (company) each closed from Settings → Your data. The panel now says "Vabg 2 Co closes with the account, since you are the only person on it…". The reply was "Your account closes on 24 Oct 2026… and Vabg 2 Co closes with it." DB: `persons.state=deletion_requested` and `deletion_requests.state=scheduled`. Shots: `a1-2-closed.png`, `a1-1-closed.png` | |
| A-MUST2 (A5, where a session began) | VERIFIED (place path checked in code only) | The row reads "Chrome on Linux · place not recorded · this device". TRUST_PROXY is unset locally, so no place can be known. The code stores the coarse network (`82.13.x.x`) and the COUNTRY_HEADER country when TRUST_PROXY=forwarded, which is what `render.yaml:40` sets (`src/core/session.ts:127-137`, `settings/page.tsx:123`). I did not see a real place locally | |
| A-S3 (A9, invite join) | VERIFIED | Signed out, `/invite/<token>` goes to "Join Vabg Three Co". It says "Olive Owner invited you to Vabg Three Co… as manager", asks only for email, name and password, and asks for no company. After the code, vabg-4 has a single membership (`vabg-3-h manager`) and the header reads "You are in Vabg Three Co · manager". Signed in, the page names the company, role and inviter, and Accept gave "You are on Vabg Three Co as viewer." Shots: `a2-invite-join.png`, `a2-signedin-invite.png` | |
| A-S4 (A9, withdrawn or mismatched invite) | VERIFIED | Withdrawn: "Vabg Three Co withdrew this invitation, so it no longer works. Ask Olive Owner for a new one… You can still join on your own below." A different address: "This invitation to Vabg Three Co was sent to a different address…". Shots: `a2-withdrawn-join.png`, `a2-mismatch.png` | |
| A-S5 (A14, 2FA QR) | VERIFIED | Setup shows an `<img alt="QR code…">`. I decoded it with jsQR to `otpauth://totp/Pantara:vabg-8b%40pantara.test?…secret=IZGG…`, which matches the key printed under it. Shot: `a3-2fa-qr.png` | |
| A-S6 (A17, raw schema text) | VERIFIED | "Delete my account" now gets 'Type "delete my account" exactly, in small letters, to close the account.' Shot: `a1-1-wrongphrase.png` | |
| A-S7 / G-D8 (withdrawn operator link wording) | VERIFIED | Joining with the withdrawn link `M_YI9PCDjJRT` gives "That invite link was withdrawn, so it no longer works. Ask whoever invited you for a fresh one." No person row was made. Shot: `a5-withdrawn-oplink.png` | |
| A-S8 (A6, pending email change) | VERIFIED | While a change is pending, "Send the code again" gives "A new code is on its way to vabg-8-typo@…" and "Cancel the change" gives "Change cancelled. Your address stays vabg-8b@…". DB: `email_pending` is NULL and the change form is back. Shot: `a3-email-pending.png` | |
| A-S9 (A2, stale "new code" line after a correction) | **STILL BROKEN** | On `/verify`, I pressed "Send a new code" and then corrected the address to vabg-8b. The card names vabg-8b, but **a line at the top of the page still says "A new code is on its way to vabg-8@pantara.test."** (`shots/a3-verify-corrected.png`). The fix keyed the resend form by address. On unmount, ActForm sends its last success to LastSaid at the top of the page, so the stale sentence moved instead of going away | `src/app/(public)/verify/page.tsx:41` (`key={target}`) together with `src/ui/ActForm.tsx:40-43` (the unmount sends `SAID_EVENT`) |
| A-S10 (A2, correction reveals that an account exists) | VERIFIED | Correcting to `dev-owner@example.test` replies "Updated. A code is on its way to dev-owner@example.test." That is the same words as a free address. The owner gets an `already-registered` mail and the person's email is unchanged. Changing the email in Settings to a taken address also answers alike: "A code is on its way… Your address changes when you enter it." The owner gets `already-registered`. On this test host only, the code box is missing for a taken address; production never shows codes | |
| A-S11 (A19, stale cookie on a members-only link) | VERIFIED | After "Sign every other device out", the ended browser opening `/jobs/J-SCAAAAT` goes to `/enter?to=%2Fjobs%2FJ-SCAAAAT`, "Sign in to open the job J-SCAAAAT…". A forged cookie gets the same. Shot: `a3-stale-members-job.png` | |
| A-C12 ("1 uses") | VERIFIED | "Link made: /join?invite=M_YI9PCDjJRT (1 use)." | |
| A-C13 ("Url is too long") | VERIFIED | "Link is too long (at most 500 characters)." | |
| A-C14 (hand over offered on owners) | VERIFIED | The button shows only on manager and viewer rows (`PeopleRoom.tsx:26` has `m.role !== "owner"`). Shot: `a2-people.png` | |
| A-C15 (/reset loses the email) | VERIFIED | `/forgot` goes to `/reset?email=vabg-4%40pantara.test` with the box filled | |
| A-C16 (export has no extension) | VERIFIED | `content-disposition: attachment; filename="export-a6eea48a.json"` | |
| A-C17 (removal signs the device out fully) | NOT CHECKED | | |
| A-C18 (invite membership before confirm) | VERIFIED | vabg-4's `memberships.created_at` is 17:41:38.587 and `verified_at` is 17:41:38.592, so it was written at confirmation | |
| A-C19 (queue not drained) | VERIFIED (environment) | With the worker running, the export reached `done` within seconds | |
| B-MUST1 / G-D1 (upheld appeal lifts the restriction) | VERIFIED | vabg-11 reported vabg-twelve. The operator upheld it, so the company was `restricted`. vabg-12 used Help → "Appeal it" (row link, prefilled with RP-31D4E5) → Appeal. The operator upheld the appeal. DB: `companies.state=active`. `/jobs/new` shows the form again, and the stranger's record went from 404 to 200. Shot: `b5-help-after-appeal.png` | |
| B-MUST2 (ignored vouch) | VERIFIED | After vabg-12 pressed Ignore (DB `ignored`), vabg-11's own record still shows "Vabg Twelve Audit Ltd · Offered". Re-offering gives "Your vouch for Vabg Twelve Audit Ltd is waiting for them." and writes no second row. Withdraw works. Shot: `b4-offerer-after-ignore.png` | |
| B-MUST3 (score and deliveries hideable) | VERIFIED | Sections now shows "Delivered work, always shown" (disabled) with the computed-facts sentence, and score is not in the order list. With every other section unticked, a stranger still sees "The wall" deliveries. With the score audience set to members, the stranger sees no score. Shot: `b6-stranger-sections-unticked.png` | |
| B-MUST4 (report evidence) | VERIFIED | The form has "Evidence, if any". DB: `reports.evidence = {"evidence": "J-VABG-EVIDENCE invoice 77"}`, and the operator card prints it | |
| B-MUST5 (licence confirmer named) | VERIFIED | Stranger: "RICS RICS-V11 · confirmed by Theo Twelve of Vabg Twelve Audit Ltd on 17 Oct 2026". The owner's Settings line matches. Mail subject: "Theo Twelve of Vabg Twelve Audit Ltd confirmed your RICS licence". Shot: `b2-stranger-licence.png` | |
| B-S6 (11 MB upload crash) | VERIFIED | An 11 MB PDF gets "Files are capped at 10 MB." with no fault. Shot: `b6-11mb.png` | |
| B-S7 (credential identity) | VERIFIED | The credential shows "IDENTITY CHECK passed on 17 Oct 2026 · A person on the account…" and, separately, "COMPANY CHECK not passed". Shot: `b3-credential.png` | |
| B-S8 (credential false claim) | VERIFIED (see new COULD 3) | Each line names its source, and the score line says how much of the score is self-stated when there is any | |
| B-S9 (credential file and link) | VERIFIED | `/c/<token>/file` returns 200 `application/pdf` named `pantara-credential-vabg-twelve.pdf` (`shots/b3-credential.pdf`). The Settings list shows `/c/<token>` as a link plus a "file" link | |
| B-S10 ("I confirm this" for no-ID people) | VERIFIED | Without a check, the row shows the reason "Pass an identity check before confirming…" and has 0 buttons (`b1-confirm-noid.png`). After the check passed, the button appears and works | |
| B-S11 (/ for strangers) | VERIFIED | `/` goes to `/welcome`. Shot: `s1-root.png` | |
| B-S12 (gates say what signing in gives) | VERIFIED | Examples: "Sign in to open Money… There you can fund a hold, and open the job behind any figure." and "Sign in to open the job J-SCAAAAT… There you can apply, counter-offer or invite…" | |
| B-S13 (market says anyone can read) | VERIFIED | The market says "Anyone can read the public ones". `/jobs/J-RSAAABZ` reads signed out with no emails, while members-only jobs and `/jobs/new` gate. Shot: `s1-public-job.png` | |
| B-S14 (first score count) | VERIFIED | demo-ferro reads "The first count · everything on the record until then, worked out when this came in: a job both sides confirmed · who they are +14, what the record says +15" | |
| B-S15 (doubled title) | VERIFIED | `<title>` is "Vabg Eleven Survey Ltd · Pantara" | |
| B-S16 (view country) | VERIFIED (as decided) | "5 opened your record in 30 days · country unknown". COUNTRY_HEADER is unset locally, so this is expected | |
| B-S17 (raw codes in replies) | VERIFIED | Replies now read "Personal profile: shown to counterparties. …" and "Your score shows to members." | |
| B-S18 (Help after an appeal) | VERIFIED | Appellant: "Appeal upheld: the decision is reversed", and "Appeal it" is gone. Reporter: see new COULD 6 | |
| B-S19 (directory opt-out) | VERIFIED (as decided) | The checkbox now explains itself. After the opt-out, a stranger gets 200 with `meta robots=noindex`, and the directory no longer lists it. I opted back in | |
| B-C20 (score in the order list) | VERIFIED | Not listed | |
| B-C21 ("0 KB") | VERIFIED | "Small file is on your record (pdf, under 1 KB)." | |
| B-C22 (no check evidence; "via manual") | STILL BROKEN (COULD, half fixed) | The ops queue now says "checked by hand". The member still uploads nothing for an identity check | `src/modules/verification/ui/*` (no file input) |
| B-C23 (mail subject) | VERIFIED | See B-MUST5 | |
| B-C24 (".." in the banner) | VERIFIED | The banner reads "The reason given: Upheld for verification: the claims were false. Posting and taking on work…" with a single full stop. Shot: `b5-restricted-home.png` | |
| B-C25 (no sign-in hint on a record) | STILL BROKEN (COULD) | A stranger on `/record/vabg-eleven` sees no line saying that signing in lets them vouch, write or report; only the header has Sign in/Join | `src/app/(public)/record/[handle]/page.tsx:69-70` (the actions render only for members) |
| B-C26 (/ops named to strangers) | VERIFIED | "Sign in to open that page; you land there straight after." | |
| B-C27 (facts strip) | VERIFIED (only "<1h" walked) | "<1h on Pantara". I did not walk the fields count | |
| B-C28 (offer, withdraw, re-offer) | VERIFIED | "You withdrew a vouch for Vabg Twelve Audit Ltd recently. A new offer to them opens 30 days after that, on 16 Nov 2026." Shot: `b4-reoffer-after-withdraw.png` | |
| G-D2 (NUL crashes) | VERIFIED | `%00` in q/field on /market and /directory signed out, and in 13 member pages as dev-viewer: all returned 200 with no "failed" page | |
| G-D3 (suspended member not told) | **STILL BROKEN (partly)** | A live session is fixed: Home, /help, /settings and /jobs/new show "Vabg Thirteen Ltd is suspended. The reason given: … Your own sign-in still works." (`g1-suspended-live.png`). **But a fresh sign-in while suspended acts as the suspended company.** The header reads "You are in Vabg Thirteen Ltd · owner", the full rail shows, there is no banner, and `/jobs/new` shows the post form (`g1b-suspended-fresh.png`; DB: the new session has `company_id` set). Acts are refused by `act.ts:166`, but the member is not told why | `src/modules/accounts/acts/sign-in.ts:22` picks the first membership regardless of `companies.state`. `src/app/layout.tsx:55-56` shows the suspended banner only when `companyId` is null |
| G-D4 (restricted Home) | VERIFIED | The banner on Home and every page names the reason, with "Appeal it on Help" | |
| G-D5 (loading states) | VERIFIED (as decided) | `loading.tsx` is in `(list)` groups for inbox, wire, money, studio, projects, societies and assistant, plus market, help, directory, settings, ops/* and others. Detail routes have none, as decided | |
| G-D6 (DB unreachable message) | NOT CHECKED | I did not stop the DB. The code now catches it: `ops/layout.tsx:14` renders `DbDown` | |
| G-D7 (audit rows mutable) | VERIFIED (catalog only) | Trigger `admin_actions_immutable BEFORE DELETE OR UPDATE` exists. Not exercised, since the DB was read-only for me | |
| G-D9 (two fault rows per crash) | NOT CHECKED | I could not provoke a crash. `src/app/error.tsx:26` still reports in an effect with no once-guard, so the dev StrictMode double is likely still there | |
| G-D10 (fail reason optional) | VERIFIED | The ops checks "Record failed" textarea is `required minLength=3` | |
| G-D11 (viewer links to unusable forms) | VERIFIED | As dev-viewer, /market, /projects and /societies have no Post, Make or Start links, and Home has no "Describe what you need". Only the "Every place in Pantara" index lists "Post a job" with its description | |
| G-D12 (report over-claims; "..") | VERIFIED | See B-MUST4 and B-C24 | |
| G-D13 (Mark seen acts on unseen repeats) | NOT CHECKED | No fault to act on. `faults.ts:10-23` looks unchanged | |
| G-D14 (scan queue) | VERIFIED (environment) | The worker is running | |

## New defects

**SHOULD**

1. **A suspended company is acted as again after a fresh sign-in, with no banner** (G-D3 remainder). Repro: the operator suspends a company at `/ops/members/<handle>` → its owner signs in on a new browser. Actual: "You are in X · owner", the full rail, no "suspended" note, and the `/jobs/new` form is offered; acts then fail. Expected: the session is not attached to a suspended company, and the banner shows. Cause: `src/modules/accounts/acts/sign-in.ts:22` (no `companies.state in ('active','restricted')` filter; `session.ts:100` already filters this way for other companies), and the banner in `src/app/layout.tsx:55-56`.
2. **The stale "A new code is on its way to <old address>" line moved to the top of `/verify`** (A-S9 remainder). See the table. Cause: `verify/page.tsx:41` together with `ActForm.tsx:40-43`.

**COULD**

3. The credential footer always says "…the fields, and the share of the score noted above, rest on what the company says". No share is noted when it is 0, or when the score is not ticked. `src/modules/records/credential-lines.ts:25`.
4. The licence kind is lowercase in the owner's list and in "Licences you could confirm" ("rics RICS-V11 · confirmed by …"), while the record and mail say "RICS". `src/modules/records/ui/RecordRoom.tsx:65` and `:76`.
5. The ops state choice reads "suspended · cannot sign in", while the member's banner says "Your own sign-in still works". `src/app/(operator)/ops/members/[company]/page.tsx:27`.
6. The reporter's Help after the appeal reads "Upheld, then appealed; the appeal is decided" and does not say the decision was reversed. It still shows the original "Operator: Upheld…" reason. `src/app/(public)/help/page.tsx:46`.
7. A stranger on a public job page reads "Open: an owner or a manager on your side may accept it or propose different terms." They have no side. `src/modules/jobs/ui/JobSituation.tsx:33` (the last branch, which a signed-out viewer reaches).
8. Saving a section's shown or hidden state replies "Section order saved." `src/modules/records/acts/looks.ts:38`.
9. A restricted member on `/jobs/new` reads the restriction twice: the top banner and the form's refusal, in different words. `src/app/layout.tsx:56` and `src/core/authz.ts:42`.
