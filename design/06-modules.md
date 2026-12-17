# 06 · Modules

Each module maps one or more SPEC sections to code. Format per module: **Spec** (the
sections and bullet counts it must satisfy), **Acts** (every write, `module.verb`),
**Queries** (every read), **Events** (what it emits), **Notifies** (which events reach
whom), **Jobs** (background), **Routes**, **Tests** (what proves it). Where a SPEC bullet
needs a specific note it is cited as `§Section · n` / `U n`.

The order below is the build order (see 12).

---

## 1. `core` (no spec section; serves §Security, §Platform)

Acts: none (acts live in modules). Services: `defineAct`, `may`, `visible`, `viewer`,
`emit`, `notify`, `enqueue`, `rate`, `search`, `env`, `log`, ports.
Tests: act contract (refusal shape, transaction rollback on throw, event written in same
tx, rate limit fails closed); `may` table coverage (every action has a rule); public route
list is the only one (grep test); every act file calls `may(` (grep test); no DML outside
acts (grep test); env schema rejects missing secrets.
Week 3 close 2026-10-26: `core/faces.ts` holds the earned faces (Iron 75, Verdigris 125, Gold 200, worn only on the Race), the boards' `COUNTS` rule and `faceSql(ref)`, one subquery inside a row's own select so a list of names never asks per name; `ui/FaceName.tsx` (`Faced`, `FaceMark`) inks a name and marks it.
Week 3 close review 2026-10-26: `faceSql` also needs the holder active, as the boards do (`race/queries.ts`).
Week 3 close 2026-10-26: `core/scan` scans every upload with ClamAV's clamd over TCP (INSTREAM, `CLAMAV_HOST`/`CLAMAV_PORT`) from `prepareFile`/`takeFile`: infected (`file-infected`) or not checkable while on (`scan-unavailable`) it is refused and nothing is stored; off, a file is stored `unscanned` and /ops/platform says scanning is off (SPEC l.73). `may` has `company.record`, owner-only: the record, its documents, credentials, vouches, appeals and the company's checks (Spec l.35). `/wire/` is a public route.
Week 3 close 2026-10-26 (faces everywhere): every other surface that names a company (market, Wire, societies, projects, inbox, network, shortlist, notifications, search, money, invoices, work, job threads, record lists, Trust) selects `faceSql` in its own row query and wraps the name in `Faced`.

## 2. `accounts` — §Account and access (14+7), §Settings (8+4), §Terms and consent (5+3)

Acts: `accounts.join` (email, password ≥12 chars, invite code if `INVITE_ONLY`, terms
version accepted → persons + companies + memberships(owner) + session + code; refuses
duplicate email with the same message as success? No: join may say "taken" — sign-in may
not; §Account · 4 applies to sign-in), `accounts.signIn` (same answer whether or not the
account exists; dummy hash compare; 2FA step if enabled; writes session with device label),
`accounts.verifyEmail` (≤5 attempts per code, 10-min TTL), `accounts.resendCode`,
`accounts.correctEmailBeforeVerify`, `accounts.requestReset`, `accounts.resetPassword`
(revokes every session incl. current), `accounts.changePassword`, `accounts.changeEmail`
(code to the new address; takes effect on verify), `accounts.endSession`,
`accounts.endOtherSessions`, `accounts.enable2fa` (TOTP + 10 recovery codes shown once),
`accounts.disable2fa`, `accounts.useRecoveryCode`, `accounts.updateSettings` (timezone,
currency, date format, contact rule), `accounts.updateProfile` (person name/headline/bio),
`accounts.addSocialLink` (a company link needs `company.record`; /settings keeps the company's links under the company, read-only to a manager, and the person's under Your links in Profile), `accounts.removeSocialLink`, `accounts.requestExport` (job),
`accounts.requestDeletion` (job, 7-day grace, shows what is kept), `accounts.acceptTerms`,
`accounts.setConsent`, `accounts.switchCompany`, `accounts.joinViaInvite`.
Queries: `sessionsFor(person)`, `settingsFor(person)`, `termsCurrent()`, `termsAcceptedBy`,
`exportStatus`.
Events: `person.joined`, `person.verified`, `session.opened`, `session.ended`,
`password.reset`, `email.changed`, `terms.accepted`, `export.requested`, `deletion.requested`.
Notifies: security events by email always (new device sign-in, password reset).
Jobs: `export.build` (zip of every row the person/company owns → file → mail link),
`deletion.run` (after grace; nulls personal fields, keeps completed-work rows per terms),
`sessions.sweep` (daily), `codes.sweep`.
Routes: `/join`, `/enter`, `/verify`, `/forgot`, `/reset`, `/settings` (one page with
tabs: account, company, privacy, notifications, sessions, data), `/invite/[code]`.
Tests: every act's write and refusal; sign-in timing within ±20% for known vs unknown
email; reset revokes all sessions; 2FA + recovery; rate limit after N failures tells
`after`; export job produces a file containing a seeded row; deletion keeps completed work;
terms re-acceptance gate blocks acts when a material version is newer than the accepted one
(§Terms · U2).
Week 3 close 2026-10-26: Settings → Privacy has "Browse privately" (Visible / Partly private / Fully private, `accounts.updateSettings` `browseMode` → `persons.browse_mode`), refused with `plan` unless the company's plan has `browse_private` (Operator, House); Free reads what it does and the plans that include it (Plans p2, p4).
Week 3 close 2026-10-26: the export lists `shortlists.person_id` (your shortlist) and `record_appearances.searcher_person_id` (companies that came up in your results) under You.

## 3. `companies` — §People inside a company (8+5)

Acts: `companies.inviteMember` (email + role; mail), `companies.withdrawInvite`,
`companies.acceptInvite`, `companies.changeRole`, `companies.removeMember` (ends that
person's sessions for this company only), `companies.transferOwnership`,
`companies.updateCompany` (name, trade, location, size, description), `companies.setFields`
(worked / wanted), `companies.changeHandle` (unique, reserved words, old handle redirects),
`companies.uploadLogo/Photo`.
Queries: `membersOf`, `companiesOf(person)`, `whoDid(subject)` (from events).
Events: `member.invited`, `member.joined`, `member.role_changed`, `member.removed`,
`ownership.transferred`, `company.changed`.
Tests: last owner cannot be removed or demoted (DB trigger and act); removing ends only
that company's sessions; every act records `actor_person_id` and `actor_company_id`.
Week 3 close 2026-10-26: `updateCompany` (directory listing included), `setFields` and `changeHandle` are the owner's (`company.record`); a manager is told why and Settings shows the reason in place of the company form (Spec l.35; Q25). Settings' contact rule says the company takes the strictest rule its owners set.

### The Capital tab (2026-11-10; Pantara-Capital-Tab.pdf, client call 2026-11-07 at 21:29 and 25:26)
`/capital` (member, under All in the rail) is the market's own query and cards restricted to capital bricks (field `CP`), read only by a
company that passed the investor check (`trustOf().investorPassed`). Any other company sees the tab locked: the count of open raises, the
fee, and how to get in (the investor check in Settings → Verification), never the raises. Raising starts in the Studio ("Raise money in
the Studio"), where a capital brick posts only for an accepted raiser at the flat raise fee (`jobs/acts/raise.ts`).

Built 2026-11-10 (second pass):
- **Raises are out of sight without the check.** `visibleTo` (jobs/queries) adds one conjunct: a `CP` job is seen only by its poster, its
  holder, an operator, or a company with a passed investor check; `commonTo`, `beyondCommon` and `COMMON_J2` follow, so cached figures
  never count a raise for the wrong viewer. `canReach` (jobs/reach) holds the same rule for acts, so save, ask, look, accept and hand-on
  answer "No such job" to anybody else. Signed out, the same conjunct holds: a public raise is not read by its code, in the sitemap, or
  in a directory card's delivered titles (audit 2026-11-10, bug 1; fixed 2026-11-13).
- **Listed only in the tab.** `marketWhere` leaves `CP` out unless `capital: true` (the tab's own list); `/market?field=CP` redirects
  to `/capital`. Saved searches and alerts are market searches, so they never match a raise. The locked tab's count is `openRaises()`,
  which names no raise.
- **Ratings** (`raise_ratings`, migration 0077; act `jobs.rateRaise`): recommend / neutral / reject plus a comment of up to 1,000
  characters, by a checked investor whose company opened the raise (a `job_looks` row), one per company per raise, rating again replaces
  it; the raiser cannot rate its own. Shown on the raise's page (`#ratings`) as counts and comments without the rater's name.
- **Order:** the tab sorts by `rated`: recommendations less rejections, then newest. Nothing paid moves a raise.
- **Risk warning** on every raise's page and on the open tab (`RiskWarning`): the UK set warning, plus "Pantara does not advise on, value
  or recommend a raise; investors' money never passes through it".

Entry by two checks, kept apart (2026-11-25, 0090; client call 2026-11-24, 57:16: "when you raise you pass through a different
system"): a **raiser check** posts raises, an **investor check** reads them. Rules in `verification/capital.ts`, enforced when an operator
records a pass (`verification.recordResult`, refused with the reason otherwise):
- Raiser: not an individual's account; the company check passed; someone on the account passed the identity check (the founder's);
  based in the UK, the US or the EU (`LISTABLE_COUNTRIES`); at least one document attached and the reviewer ticks that they read the
  financials, the cap table and the pitch and found nobody barred from raising.
- Investor: someone on the account passed the identity check, plus a proof by region (`region`, `country`, `basis`):
  US `us_verified` (a third party's accredited-investor letter) or `us_min_investment` (at least $200,000 for an individual's account,
  $1,000,000 for a company, with a written statement and its date); UK `uk_hnw` or `uk_sophisticated` with a statement signed in the
  last 12 months, which **lapses 12 months after signing** (`expires_at`); EU `eu_national` with the member state.
- Every gate reads a pass whose `expires_at` is null or ahead (`core/trust`, `jobs/queries investorSql`, `jobs/reach`), so a lapsed
  investor sees no raise even before the daily job `verification.lapse` (03:15) marks it `expired` and tells the company. A month
  before, it tells them once (`reminded_at`), and they may start the renewal while the old pass still counts; when the renewal passes,
  the old one is marked expired.
- The identity port carries the investor's region, so an accredited-investor verifier can be plugged in per region; until one is chosen
  the manual reviewer reads the proof on /ops/checks, where the member's region, basis, statement date and minimum are filled in and
  can be corrected before passing.
- Companies that had passed the investor check before 0090 (when it also posted raises) got a passed raiser check carried over.

**Reports of a raise** (2026-11-25; Capital Tab "Reviews and reports"): `jobs.reportRaise` lets a company that can reach a raise (a
checked investor) report it as deceiving or seriously wrong, once while its report is open, never its own (a `reports` row of kind `job`
naming the raiser in `subject_company_id`, on the `reports` rate budget; server action `reportRaiseAction`, the button is the
frontend's). When an operator upholds it (`admin.decideReport`), an open raise is withdrawn (`job.taken_down`; a raise holds nothing, so
no money moves), the raiser is told "A raise of yours was taken down", and Trust Score **rules 5** count it like an upheld message
report (−5 for a year, at most −20 together, given back if an appeal is upheld).

**The accredited raiser badge** (2026-11-25; Capital Tab "Badges"): a `raise_closed` check, started from Settings → Verification by an
accepted raiser, with the filing attached (a US Form D, a UK SH01); an operator passes it only with a document attached. Passed, the
company carries the badge: `core/trust accreditedRaiserSql`, read as `badges.accreditedRaiser` on the record and `poster_accredited` on
the market's and the job page's rows. Drawing it is the frontend's.

**Investor plans** (2026-11-25, 0091; user direction: per company, in GBP): Investor £199 a month or £1,099 for six months, Investor Pro
£499 or £2,749 (`investor_plans`). Their own track beside the company plan: `investor_subscriptions` and `companies.investor_plan`, moved
only by `premium.subscribeInvestor` / `premium.cancelInvestor`, the activation (`activateInvestorNow`: the operator's
`admin.activateSubscription` on the same /ops/money list, or the rail's `plan.payment_received`) and `premium.expire`, which ends a
period on either track. Nothing on the company plan's side (credits, caps, House) moves.
- Reading raises needs the investor check *and* a plan (`core/trust raiseInPlanSql` in `visibleTo` and `canReach`, `readsCapital`):
  Investor sees and backs raises of 50,000 or below in the raise's own currency (`raise_cap_minor`), Pro every raise. While testing is
  open (`OPEN_ACCESS`) every company reads as Investor Pro, as every Free company reads as House.
- `raiseRatings`: Pro also reads which company gave each rating (`by`) and how many times the raise was viewed (`views`, one company
  one day one view); everyone else reads them without names.
- Badges: `investorBadgeSql` is silver (Investor) or gold (Pro), only with a paid plan (open testing earns none), a passed investor
  check that has not lapsed, an identity check on the account, and `companies.show_investor_badge` (act `premium.showInvestorBadge`).
  Read as `badges.investor` on the record.
- Server actions `subscribeInvestorAction`, `cancelInvestorAction`, `showInvestorBadgeAction`; queries `investorPlans`, `investorOf`.
  The Plans page section, the badge and the Pro columns are the frontend's.

Not built from the document yet (each rests on the plans above): open calls, alerts (weekly digest / instant), the monthly report,
thesis matching, past investments on the work card, alerts when a backed company posts again, notes / watch list / pipeline,
investor-only societies, export.

Screens 2026-12-07 and 2026-12-08 (PR #55): on `/capital` a raise is its own card (`jobs/ui/market/RaiseCard`): the raiser and its score,
the amount sought and the clock, the pitch in brief, Checked and Accredited raiser badges, the three rating counts, documents of 3, views,
the reader's pipeline stage, save and share (the Market's post card had squeezed a raise's company name to nothing and wrapped its date one
letter a line). The last 30 days sit in the left column. `/capital/pipeline` is a lane per stage (Watching, Talking, Diligence, Backed,
Passed), each led by its icon and its count, stacked on a phone and side by side from 768px (sliding sideways where five do not fit); each
card leads with the amount sought and carries one action. New read, read only: `jobs/market-queries` `raiseTallies(jobIds)`, the three
rating counts per raise for rows the list already read through `visibleTo`, never who rated; `JobPost` exports `Bookmark`, `ACT` and
`SAVE` for the raise card. A raise's own page is still the generic job page (a product decision first).


### Your Pantara on Home (2026-11-11, client call 2026-11-07, 23:00)

"The home should be an oversight of your Pantara." `companies/overview.ts` `overviewOf(companyId, personId)` counts stored rows only:
earned (jobs paid to the company as holder in `OVERVIEW_DAYS` = 30), work it holds and how much is past its deadline, its open jobs and
their worth, projects with this week's views and offers (`projectsInsightsOf`), record views, its Wire posts with likes and replies, the
societies it runs and their members, credits (`creditsAvailable`), the member's unread notifications, and what it owes Pantara (`owedOf`).
`ui/Overview.tsx` draws one tile per place, each a door to it; a tile with nothing yet says what it is for. Home (`app/(member)/page.tsx`)
opens on it once a company has started (not on the first-steps view). Society income waits on paid societies (Stripe Connect).
Tests: `companies/__tests__/overview.test.ts`.
## 4. `verification` — SCOPE p4 "Identity checks before work, and an investor check for capital bricks"; §Account · 11

Acts: `verification.start(kind)` → port `IdentityCheck`; `verification.recordResult`
(webhook or operator; writes `checked_by`, `checked_at`), `verification.operatorConfirm`.
Queries: `checksFor(company)`, `isVerifiedFor(action)`.
Gate: `may("job.accept")` requires a passed person check; `may("job.accept")` on a job in
field `CP` (Capital) additionally requires `investor` passed and not lapsed (SCOPE); posting one requires `raiser` passed (0090, see
§The Capital tab). Both are rules in
`authz.ts`, not UI.
Tests: accept refused without check with the reason; capital job refused without investor
check.
Built 2026-10-14: port `core/ports/identity.ts` (`manual`), acts `verification.start`
(person by the person; entity/investor by an owner or manager of the company, one open or
passed row per kind) and `verification.recordResult` (operator; writes `checked_by`,
`checked_at`, an `admin_actions` row, notifies owners/managers through `notify()`),
queries `checksFor`, `passed`, `pendingChecks`, `decidedChecks`, Settings → Verification
room. The `job.accept` gate lands with the jobs module in week 2.

## 5. `records` — §A company record (12+6), §How a record looks (11+6)

Acts: `records.uploadDocument`, `records.removeDocument`, `records.removeImage`, `records.declareLicence`, `records.confirmLicence` (by
another person; DB refuses self), `records.setVisibility(field, audience)`,
`records.setSections(order, shown)`, `records.setHeadline`, `records.pinJob`,
`records.hideJob`, `records.setScoreAudience`, `records.setDirectoryListing`,
`records.attachPersonalProfile`, `records.makeCredential(fields)`, `records.revokeCredential`,
`records.toggleViewers`.
Queries: `recordFor(handle, viewer, previewAs?)` (THE resolver-driven read), `scoreBreakdown`,
`scoreHistory`, `deliveriesOf`, `credentialByToken` (no session), `viewsOf`.
Events: `document.uploaded`, `licence.confirmed`, `record.changed`, `credential.made`.
Jobs: `score.recompute(company)` (also run inline by acts that move the score).
Routes: `/record` (own), `/record/[handle]`, `/record/[handle]/history`, `/c/[token]`
(credential, public), `/@[handle]` → redirect to `/record/[handle]`; OG image per record.
Tests: resolver matrix (4 audiences × 3 viewer kinds × computed/not); self-confirm refused
by the DB; vanity change leaves a redirect; a view stores who viewed and how they show (0059);
preview-as renders without changing the session.
Week 3 fix 2026-10-25: `/record/[handle]` draws the switchable sections in the stored order through `drawnSections`, and the Documents and vouches tab and its count follow only what is drawn, the confirmed vouches the company gave included (QA W3-4); `member.joined`, `member.removed` and `member.left` recompute the score, and closing an account writes `member.left` for each company the person leaves, whose recount runs after the erasure commits (an after-commit listener; a failure is a fault, never a held erasure) (QA W3-5); `pinJob` locks the company row first (`for no key update`) and places a new pin after the last position, so pins at once keep the five-pin ceiling (QA W3-10a); `revokeCredential` refuses an unknown or already-revoked credential and emits nothing (QA W3-10b).
Week 3 close 2026-10-26: score rules 3 (`SCORE_RULES = 3`, `changesSince` names every rule a recount crosses): a verified company's checks and facts count 50 (`identity.verified`; `core/trust.verifiedCompany`), a confirmed job raises delivery only from a verified poster (`delivery.unverified` counts the rest), and `identity.passed` / `member.*` also recount the poster's holders (Milestones p1 §5); `confirmLicence` refuses `no-work-together` unless the confirmer's company has settled work with the holder (`core/trust.workedWith`), and `licencesToConfirm(personId, companyId)` lists only those; `computeScore` returns a `trace` and `recordFor` a `scoreTrace` the score panel lists under each part, a job the reader may not see told as "A private job" with only whether it counted and its month (SPEC l.56); `computeScore` for the trace runs once per request (React `cache`). No migration.
Built 2026-10-14 (`records.test.ts`): migration 0004 (documents, licences with the
self-confirm trigger, record_visibility, sections, pins, hidden jobs, views, view opt,
credentials; vouches table with its confirmer trigger), `core/visibility.ts` (THE resolver:
`viewerKindFor` incl. preview-as that only lowers, `visible` with computed fields exempt
and the score's own audience), `core/files.ts` (`takeFile`: bytes sniffed, 10 MB cap,
random key; `fileForViewer` follows the record's `documents` audience), `core/views.ts`,
`core/stats.ts` (regularized incomplete beta → q05), `records/score.ts` (identity 20,
profile 30, delivery 50 via Beta q05, paying 25, self cap 50; history row per change
naming the cause; never reads vouches — a test greps), listeners on every event that can
move it, acts uploadDocument/removeDocument/uploadImage/removeImage (the row, then its stored file after commit; a licence keeps its declaration)/declareLicence/confirmLicence (verified outsider
only), setVisibility/setSections/setHeadline/pin/unpin/hide/unhide/setScoreAudience/
toggleViewers/attachPersonalProfile, makeCredential/revokeCredential; `recordFor` (one
resolver-driven read), `credentialByToken` (no session), pages `/record`,
`/record/[handle]` (+`?as=`), `/record/[handle]/history`, `/c/[token]`, Settings → Record.
Not yet: OG image per record (week 4 every-screen pass), reports and appeals (moderation).
Week 3 close 2026-10-26: the record's header shows the availability flag (`availabilityShown`) under the directory's rule: set, not past its date, the company listed (SPEC l.393).
Week 3 close 2026-10-26: the record header names the company in its face's ink with the face's mark (`recordFor` company.face).
Week 3 close 2026-10-26: the record's tab strip follows the stored section order, the Trust Score last (Q28); every look, document, licence-declaring and credential act is the owner's (`company.record`; confirming another company's licence stays `company.act`) (Spec l.35).
Week 3 close 2026-10-26: who viewed (Plans p2 "BEING SEEN", p4 "Browsing privately", over SPEC l.110): `noteRecordView(..., actor)` stores the viewer's person, company and `browseModeOf` mode (their choice while their company's plan has `browse_private`, else visible); `recordFor().views` (`viewsOf`, own people, views switched on) is the count and countries over `max(30, views_days)` days plus `who` — visible by name and company link, partly private as "A member in <field> in <city>" (only what that company shows members), fully private counted only — on Operator (30 days) and House (365 days); Free and an Operator browsing privately get `why` instead (House keeps the list, `views_while_private`); `ui/record/Viewers`. `/record/[handle]` refuses a person's 121st distinct record in an hour with a slow-down page and one `record.views` fault an hour (`tooManyViews`, `VIEW_LIMIT` 120); `core.sweep` deletes views older than 365 days (`sweepViews`). Migration 0059.
Week 3 close review 2026-10-26: a signed-in view goes through `admitRecordView`, awaited before the page draws: the hourly count and the insert run in one transaction under the person's advisory lock (`views:<person>`), so opens at once cannot all pass `VIEW_LIMIT`; a view that cannot be counted is refused (the slow-down page). Signed out stays fire-and-forget (`noteRecordView`).
Week 3 close 2026-10-26: your views and searches over time (Plans p2 "BEING SEEN"): `viewsOf` adds `weeks` from `viewsByWeek(company, views_days)` (record views and `record_appearances` per Monday week, zeros kept) for Operator (30 days) and House (365); Free reads `weeksWhy` ("…come with Operator."). `Viewers` draws a bar a week for each with "The weeks as a table" beside it (`views-over-time.test.ts`).
Week 3 close QA 2026-10-26: `who` lists each person by their latest view in the window, so one whose latest view was fully private is only counted, whatever older views showed; the weeks table's scrolling box is a focusable region (axe `scrollable-region-focusable`).
Week 3 close QA 2026-10-26: a history row's parts are the parts as they counted (`scoreSplit`: checks and facts capped, 50 once verified), so they add up to its change; the row that turns a company verified reads "who they are +36: verified, so checks and facts count 50" (`score-rules3.test.ts`).
Week 3 close 2026-10-26: rules 4 (Capital Tab p4 "report unwanted messages, which counts against the sender's trust score"): `components.conduct` is −5 per `conversation` report about the company that an operator upheld in the last 365 days and no appeal reversed, at most −20, the score never below 0; `report.decided` and `appeal.decided` recount the reported company in the act's transaction, and the daily `records.reportsAge` (`records/jobs.ts`, schedule 03:25) writes `report.aged_out` when one turns a year old; the trace lists the reports' dates to the company only, anyone else reads the count; Score shows a fifth part, "Reports about its messages" (`score-rules4.test.ts`).
2026-11-25: rules 5 (Capital Tab "Reviews and reports"): an upheld report of a raise (kind `job` on a `CP` job) counts in `components.conduct` as an upheld message report does, deduplicated per subject; `records/events` recounts the raiser on `report.decided` and `appeal.decided` for kinds `conversation` and `job`.
Screens 2026-12-08 (PR #55, Kirill's evening notes): the person profile (`/record/<handle>/people/<id>`, `records/ui/person`) is finished. Its head card carries the picture, name, headline, role at the company, where they are, links, badges and four figures that count up (confirmed jobs, clients, vouches, on Pantara since); under it ringed sections that rise in: about, the work on Pantara as job cards with its fields as a bar (`work.ts`), the track record as a timeline, fields and skills, worked with, vouches, synergies, mutuals. Sample parts, each wearing a Sample chip and marked `// PLACEHOLDER (backend)` in code: the track record (roles before Pantara), skills, the gallery (the house's own photographs, `record/Gallery`), people you both know (shown to another company's reader only); the links are the company's record links, not the person's own, because the record read returns no person `social_links` with a visibility rule (saving them works). Settings edits the profile: name, headline and bio save through `accounts.updateProfile`; skills, track record and gallery are disabled cards marked coming soon (`ProfileEditor`, `CardsEditor`). DEVIATIONS 2026-12-08.
Screens 2026-12-08: the company record's picture is set or changed from a pencil on the avatar itself, drawn only for the record's own company (to `/settings#record`); the "Set a picture" button under the headline is gone. Available for work is a plain green pill with its date and no bar before it.

## 6. `vouches` — §Vouches (9+6)

Acts: `vouches.offer`, `vouches.confirm`, `vouches.ignore`, `vouches.withdraw`.
Queries: `vouchesOn(company, viewer)` (only confirmed; offered visible only to the pair's
inbox request), `pairVouch(a, b)`.
Events: `vouch.offered`, `vouch.confirmed`, `vouch.withdrawn`; listener on `job.confirmed`
marks the pair's vouch `superseded`.
Notifies: offer → to company's inbox as a `request`; never notify the offerer of `ignored`.
Tests: duplicate pair refused; monthly ceiling; self-confirm refused by DB; score
recompute reads zero vouch rows (test asserts the score query never joins `vouches`);
network draws dotted for vouch, solid for a job.
Week 3 fix 2026-10-25: an ignored offer reads as waiting in the offerer's sent requests (`requestsSentBy`) and a withdraw expires its declined request; migration 0058 expires those left declined before the fix (QA W3-2); the withdraw confirm says who may offer again and when (QA W3-10c).
Built 2026-10-14 (`vouches.test.ts`): the four acts (offer writes one `requests` row for
the recipient and nothing visible anywhere; ignore tells nobody; withdraw removes from
both records), listener superseding on `job.confirmed`, queries, "Offer a vouch" on
another company's record, `/inbox/requests` (the one inbox of requests, owned by messages).
Ceiling 5 a month (DEVIATIONS). The network's dotted line lands with the network module.
Week 3 close 2026-10-26: a withdrawal marks its request `withdrawn` and reads "Withdrawn" to both sides (0063 relabels the old ones; Q30); an offer made back to a company whose offer waits or was ignored confirms theirs (`confirmed_by_offer`) and counts in the monthly ceiling (Q27); the year picker reaches back `VOUCH_YEARS` = 30; offer, confirm, ignore and withdraw are the owner's (Spec l.35).
Week 3 close review 2026-10-26: the offer back's sentence names the field and year of their offer it confirms ("your offer confirms theirs: <field>, <year>"); the field and year just chosen are not kept.
Week 3 close QA 2026-10-26 (NEW-F7-1): an ignored offer leaves the recipient's requests, so `vouchBetween` keeps `ignored` for the recipient (the offerer still reads `offered`) and the record of a company whose offer waits on you or you ignored draws "Offer a vouch" under "They offered you a vouch; offer one back and it confirms theirs." ("It also waits in your requests." while pending) (`record-page.test.ts`).

## 7. `jobs` — §Posting work (11+7), §A job (9+6), §The work list (8+4), §The market (10+5)

Acts: `jobs.saveDraft`, `jobs.post` (THE one posting act: used by the form, the Studio,
the assistant and "turn conversation into a job"; writes job + criteria + hold request if
payment terms say so), `jobs.edit` (only `open` and unheld; writes `job.edited` with diff),
`jobs.withdraw(reason)`, `jobs.repost`, `jobs.saveTemplate`, `jobs.postFromTemplate`,
`jobs.invite(company)` (a licensed field's job offered to a company without that confirmed licence still goes, and the poster is told it cannot be accepted until they add one; the same on an offer made at posting or from a plan: `licenceNote`, tester 2026-12-12), `jobs.respondToInvitation`, `jobs.ask` (over 2000 characters refused in words, nothing kept; the box sets no maxlength so a long paste is not cut short), `jobs.answer`,
`jobs.accept` (FOR UPDATE; refuses with reason: held, not visible, own job, role,
unverified, licence required, capital check), `jobs.counterOffer`, `jobs.decideCounterOffer`,
`jobs.handBack(reason)` (before `delivered`; not a failure for the score if before any
delivery), `jobs.proposeHandOn`, `jobs.decideHandOn`, `jobs.deliver`, `jobs.confirm` (each
side; flips to `confirmed` when both), `jobs.dispute(reason)`, `jobs.saveJob`,
`jobs.unsaveJob`, `jobs.saveSearch`, `jobs.deleteSearch`, `jobs.exportWorkList` (job → CSV).
2026-12-11 (design/44 B16): `jobs.deliver` takes a note, a link and a file; `deliveriesOf(job, viewer)` reads them for the job's two sides and an operator.
Queries: `market(params, viewer)` — ONE query: filters (field, price range, deadline,
state, payment terms, society), search (tsvector), sort (price, deadline, age), paging
(cursor), visibility in `WHERE` (public, or members, or society where viewer is a member);
`jobByCode(code, viewer)`, `historyOf(job)` (events), `questionsOf`, `workList(company,
split: mine|waiting|overdue|next, filters)`, `typicalPrice(field)` (from `prices`),
`lookingNow(job)` (aggregate views).
Events: `job.posted`, `job.edited`, `job.withdrawn`, `job.reposted`, `job.invited`,
`job.question`, `job.answered`, `job.accepted`, `job.counter_offered`,
`job.counter_decided`, `job.handed_back`, `job.hand_on_proposed`, `job.handed_on`,
`job.delivered`, `job.confirmed_by`, `job.confirmed`, `job.disputed`, `job.expired`.
Notifies: poster on accept/deliver/confirm/question/counter; holder on answer/counter
decision/confirm/dispute; invited company on invite.
Jobs: `jobs.expire` (hourly: open past deadline with no holder → expired),
`searches.evaluate` (every 10 min: new matches → notification).
Routes: `/market`, `/market/saved`, `/jobs/new`, `/jobs/[code]`, `/jobs/[code]/edit`,
`/work`, `/work/export`.
Tests: concurrency (20 parallel accepts → exactly one `ok`); every refusal names its
reason; criteria frozen after accept; edit writes history; the same act serves `/work`
and `/jobs/[code]` (test calls both wrappers); market visibility (society-scoped job
invisible to a non-member in the query, not the page); paging; overdue computed from
deadline.
Built 2026-10-14 (`post.test.ts`, `work.test.ts`, 14 tests): every act above except
`jobs.exportWorkList` (a route handler, `/work/export`, reads the same `workList` query).
`core/trust.ts` gives the accept gate what it needs (identity, investor, confirmed
licences; the licence list was empty until 2026-10-14, when writing the demo dataset through
the acts showed nobody could accept a licensed field, see `work.test.ts`). `takeJob()` is the one path to a holder (accept, invitation,
counter-offer acceptance) and opens the job room. `JobControls` renders the moves on
`/jobs/[code]`, `/work` and the market list from the same server actions. The 20-parallel
accept test passes on real Postgres (`FOR UPDATE`). Society visibility refuses until the
societies module exists. Money reacts to `job.accepted`/`job.confirmed` in the next step.
Week 3 close 2026-10-26: the job page's parties (hero line and the two Party cards) carry each side's face (`partiesOf` face).
Week 3 close 2026-10-26: by plan (Pantara-Plans.pdf p1–p2): open jobs 3 / 20 / no limit; saved searches 3 / 20 / no limit, Free's
alerts one notice a day (`searches.daily`), the others' at once (`searches.evaluate` skips Free); job templates 3 for Free;
how many are viewing a job (job page, cards, home) and the poster, terms and society filters on Operator and House, Free told
they come with Operator; new filters `posterScore`, `paysOnTime`, `newPosters` in `marketWhere` (`plans-market.test.tsx`).
Week 3 close QA 2026-10-26: the Settled tape (Market, Wire) reads a row against its own field and currency's median (`vsTypical`, never a thin one, never a demo row) in whole percent (`settled-tape.test.tsx`).
Screens 2026-12-08 (PR #55): the job page's price card is `MoneyRoad` redrawn (design/11 "The rounds of 2026-12-07 and 2026-12-08"): the state and amount, five stops edge to edge with icons, the stop the money is on ringed, the facts as chips, the road running down on a phone; two explainer lines left the page. Post a job drops its CSV help, the price hint, the offer-to-one hint and the card step's subtitle, and says the competition line plainer; Saved (`/market/saved`) drops its saved searches' line. Card pictures: Standard is twelve animals with 57 to 60 (Owl, Crab, Ladybird, Snail); `schema.ts` `cardBg` takes up to 60 and migration `0128_job_card_bg_sixty` widens `jobs_card_bg_check` to 1 to 60 (nothing rewritten; the down clears 57 to 60 and restores 56). The `/bricks` board added and removed the same evening is not in the product: the brick page Kirill means is `/jobs/[code]`.

### Request to take (2026-11-11, Take-Rate §5.2; 0082)

"Taking a brick is a request. The poster is notified and approves one requester." `jobs.approval` is set by `writeJob` on every job posted
since 0082, except one offered to one company (the poster chose already) and a competition (entered, not taken); jobs posted before keep
their first-come Accept. On an approval job `jobs.accept` runs every check `takeJob` makes (`{ check: true }` stops before the write) and
writes an ask: a `counter_offers` row with no price and no date of its own, `job.take_requested`, the poster told. One standing ask per
company; it is withdrawn with `jobs.withdrawCounterOffer`. The poster approves on the offer board ("Approve them"), which is
`jobs.decideCounterOffer`: the asker is judged again, becomes the holder, and everyone else who asked, offered or was invited is told
(`closeWaiting`). An invitee's Accept still takes the job at once. `ask-queries.ts` `myAskOn`; `JobControls` says "Ask to take it" or
"You asked to take it" with Withdraw; `OfferBoard` reads an ask as "Asks to take it as posted". Older tests take jobs through
`tests/setup/helpers.ts` `acceptNow` (ask, then the poster's owner approves). Not built yet from the same doc: the trust drop on a
withdrawal after asks (Ops Watch lists them), auto-approve after 3 days (Q5, his to confirm). Tests: `jobs/__tests__/request-to-take.test.ts`.

### Competitions (2026-11-11, client call 2026-11-07, 20:25; 0081)

"I put up a prize pool of £10,000 and that is a competition brick … the winner, based on how the creator of the brick chose it, that award goes
to them … the same exact financial infrastructure: we take the fee and the money gets released." `jobs.kind = competition`, posted with
`jobs.post` `competition: true` (form: Step 3's tick; the Studio: `COMPETITION_LINE`, `jobs_post`). `writeJob` forces `hold: on_post` (the
prize is paid in at posting, with the take rate on top), needs a price and a deadline (entries close then), and refuses a direct offer or
a raise. `acts/competition.ts`: `jobs.enter` (the same checks as taking a job, made at entry; one entry per company, changed until the
deadline), `jobs.withdrawEntry`, `jobs.pickWinner` (poster; the prize must be held): the winner becomes the holder with the job
`delivered`, the room opens, `job.accepted` and `job.delivered` are emitted (so the hold learns its payee), and the pick is the poster's
confirmation; the winner's `jobs.confirm` settles it and the prize is released as any job. Accept and counter-offers refuse a competition;
withdrawal refuses once entries are in; `jobs.expire` skips one with entries (it waits for its winner) and expires one nobody entered.
`competition-queries.ts` `entriesFor`: the poster reads every entry, an entrant its own, anyone else the count. UI: `ui/job/Competition.tsx`
(`#entries`), `ui/CompetitionMark.tsx` on the card and page. Ops Watch lists competitions closed more than `UNPICKED_DAYS` (14) with entries
and no winner. Tests: `jobs/__tests__/competition.test.ts`.

### Ready jobs and Pantara AI buying work (2026-12-17; Checklist 52-54, 59; 0162; design/53)

- Reads: `core/readiness` (`judge`, `readyFactsOfJob`, the terms' version), `core/job-terms` (`recordTerms`, `termsOfJob`, `ruleTick`),
  `jobs/ready-gate` (`notReadyWhy`: the start gate for jobs posted under a tick), `jobs/ready-queries` (`readyPanelOf`: the owner from posting,
  the holder from acceptance, nobody else), `jobs/shortlist-queries` (`shortlistOf`: the owner only).
- Act: `jobs.setAccess` (poster; tier commit). `jobs.accept`/`jobs.decideCounterOffer` refuse `not-ready`; `jobs.confirm` takes the server-only
  `__auto: "checks_passed"`.
- Listeners (`jobs/events`): the shortlist on every ask (`job_shortlists`), the delivery check on `job.delivered` (`job.delivery_checked`).
- Background (`jobs/jobs`): `jobs.chase` (hourly: pay in, halfway, a day before; once each, `job.chased`), `jobs.autoApprove` (hourly: 3 days
  after delivery, `confirmations.automatic = 'no_answer'`). `studio.buyWork` (every 15 minutes; studio composes jobs and projects' pots):
  approve the first pick within the pot's per-item limit in the owner's seat, else ask once (`job.ai_approved`, `job.ai_asked`); confirm a
  delivery whose checks passed within the limit (`job.ai_released`).

## 8. `projects` — §Projects (8+5)

Acts: `projects.create`, `projects.addJob`, `projects.removeJob`, `projects.reorder`,
`projects.setDependency` (cycle check), `projects.removeDependency`, `projects.inviteCompany(part)`,
`projects.respondToInvite`.
Queries: `projectByCode(viewer)` with derived state per job (blocked/open/done), totals
(cost = Σ price, committed = Σ accepted+, remaining), timeline from stored dates.
Events: `project.created`, `project.changed`, `project.step_unblocked` (emitted by a
listener on `job.confirmed`/`job.paid`).
Notifies: holder of an unblocked step.
Tests: cycle refused by DB; unblock notification fires once; cost never stored.
Built 2026-10-14 (`projects.test.ts`): all eight acts; `projectByCode` derives
blocked/open/running/done per job and the project state, cost/committed/remaining and
the timeline from stored dates; `events.ts` raises `project.step_unblocked` once per
step; pages `/projects`, `/projects/[code]`. `prices.typicalPrice` (median, quartiles,
sample codes, median weeks from accepted→confirmed; thin under three, demo excluded) is
the first piece of §17.

### Project brief and workspace (2026-11-07, client call P14, P15)

Migration 0073: `projects.existing_business`, `business_context`, `reference_links` (jsonb, http/https only) and `project_collaborators` (project, person). `projects.create` takes the brief; `projects.updateBrief` (owner, `job.poster`) replaces it. A collaborator must be a current member of the owning company (`memberships`, not removed): no invitation or email is sent, a person of another company is refused (`not-a-member`). The context and the names are read by the owner only. `workspace-queries.ts`: `briefOf`, `workspaceOf` (the project's plans split by `PlanCard.ai.by`, each brick with the state of the job it became) and `insightsOf` (posted, open, in hand, closed, saved by, questions asked, all from stored rows; nothing counts views: `job_views` has no writer yet). Page: `ui/Brief.tsx`, `ui/Workspace.tsx` (the market preview is `MarketCard` inert; "Change before posting" runs `studio.editRows` at the plan's `at`). Tests: `projects/__tests__/brief.test.ts`.

**Existing-business step (client call 2026-11-07, 01:37 and 10:15; migration 0084 `projects.business_profile` jsonb).** "Existing business?" opens a step modelled on Whop's: type of business (Education, Ecommerce, Software, Services, Platform, Brick and mortar, Events, Other), monthly revenue band (under 50k, 50k to 250k, 250k to 500k, 500k to 1M, 1M to 5M, over 5M, in the company's own currency so no symbol), website (prefilled from a work email's domain, never gmail, outlook and the like) and goal (grow revenue, launch a product, migrate or rebuild, fix operations, other) are required; team size, roles covered, audience and channels, and tools (offered per type, plus free text) are optional. `projects/profile.ts` holds the allowed values; `CreateProjectInput` and `UpdateBriefInput` refuse an existing business without the four, a value outside the lists, a tool not offered for the type, and a website that is not http or https (a bare domain gets https://). Owner only reads it: the Details section lists it, and `projectContext` gives the Studio a `brief.business` list of label and value, so a cut inside the project plans from it. Turning "existing business" off clears it. A project made before 0084 keeps its context and has no profile until its owner edits the details.
Project map (2026-11-14, client call 2026-11-13: "one overview, central map ... you don't get taken to another page"; since 2026-11-15 these sit in the Overview and Map & run tabs, see design/29). The Overview tab opens with `ui/Overview.tsx` (jobs closed, the average Trust Score of the companies in the project other than the owner, each read through `redactForViewer` so a hidden score counts nothing and "—" says too few; and, for the owner, how many companies have a standing ask or offer waiting on a yes, `overviewOf` over `counter_offers` in state `proposed`) and, for the owner, `ui/ProjectMap.tsx` per plan: every brick (`Workspace.bricks`, the plan's own order) a card in its step's column, joined by what it waits on (`agent/ui/board/graph.ts` `layout`, `chainOf`, `shapeNotes`), a posted brick linking to its job with an "N asked" chip to the offer board. Drag a card onto another, or press its earlier/later arrows, to reorder (`moveBrickAction` = `studio.editRows` `order`; a move above a brick it waits on is refused and put back). A brick dropped onto a card sits beside it: it waits on what that card waits on, never on itself or on a brick that waits on it (`map-model.ts` `dropLinks`, sent as `set` `dependsOn` in the same write), so it moves on the map and not only in number; a refused move re-reads the plan (owner, 2026-11-14); "+ Add a brick" is `studio.editRows` `add` with "Waits on". Both stop once the plan is posted (a posted plan is edited on its jobs, and a job is added with "Add one of your jobs" below). Each brick Pantara AI can make wears a dashed brand outline; `AiSwitch compact` is its on/off switch (`studio.setBy`), and switched on the outline is a turning light (a brick being made, a quicker one); `prefers-reduced-motion` keeps the outline still. **Run project** (`ui/RunProject.tsx`, `ui/map-model.ts` `runPlan`, `runPick`; client call 2026-11-07): the member picks what runs: **Everything**, **Pantara AI first** (its bricks only, nothing posted) or **Only what I pick** (chips of the bricks that can start or post). Then the free `studio.quoteAiWork` for each AI brick in it (a brick it says no to is named and left out), one confirm that lists each price and the total, then `studio.runAiWorks` (all or none under the credit lock; the pieces run side by side after commit) and `studio.postPlan` for the human bricks chosen that do not wait on Pantara AI work; nothing is posted that was not chosen. **Pantara AI results** (`ui/AiResults.tsx`, at the foot of the project page): one list of every piece across the project's plans, each with its state, Open and **Run again** (`quoteRunAction` with `redo`, a confirm naming the credits, then `studio.runAiWorks`; the earlier version stays at its address), and "N bricks are ready for the market · Post them" behind a confirm (`postReadyAction`); the page re-reads every 4 s while any brick is making, shows each brick's state in place, and the held bricks are posted by the server once the work they wait on is done (`studio.postAfterAi` → job `studio.postHeld`, design/35; since 2026-12-14 the page need not stay open). Capital bricks and unpriced bricks are left out (the panel says how many need a price). A batch uses two `studio.decompose`-gated calls a brick (30 an hour). Notifications: the poster is already told of each ask (`job.take_requested`) and counter-offer (`job.counter_offered`) in `jobs/acts/accept.ts`; nothing added. Actions: `_actions/project-map.ts`. Tests: `projects/__tests__/project-map.test.tsx`.

### Deleting a project (2026-11-14, client call 2026-11-13: "there's no delete button")

`projects.delete` (`acts/delete.ts`, `job.poster`: the owning company; tier `money`, since a company cannot take it back). The project row is locked, then
its jobs. Refused (`in-progress`, naming the job codes and what to do) while any job is accepted, delivered, confirmed, paid, disputed or handed back, or is held
by a company, or has a hold in `pending`, `held` or `frozen`. Otherwise, in one transaction: its steps, dependencies, invitations (`project_members`) and the
project's pins go; its jobs (draft, open, withdrawn or expired) stay as single jobs with `project_id` null, still on the market if open; its plans stay in the
Studio with `project_id` null; its conversations stay (the foreign key sets null); its documents, collaborators and the sealed files and stored objects are
removed; `project.deleted` is emitted, and each company invited or joined is told (`project.deleted` notice, linking the deleting company's record; review 2026-11-17). The outcome says all of this. UI: `DeleteProject` (two presses: the first says what stays, the second deletes) on a card
of the Projects list (owned ones), the head of the project page and the Studio sidebar's project row. No migration.

### Project documents (2026-11-11, client call 2026-11-07, 16:18 and 16:50)

Migration 0080 `project_documents` (project, file, name, kind pdf|text, added_by_person_id, state reading|read|unread, digest, says, credits). Acts
`projects.addDocument` and `projects.removeDocument` (`acts/documents.ts`, owner, `job.poster`): at most `PROJECT_DOCS` (10) per project, a PDF
or UTF-8 text file up to 10 MB (`core/files` takes `text/plain` only where a caller lists it), kept sealed as `files.kind = project_document`,
so `fileForViewer` serves it to the owning company and operators only. A PDF is refused before anything is kept when the company lacks the
`answer_doc` price (5 credits). The job `projects.readDocument` (`projects/jobs.ts`) reads each once: a text file is kept as it is (6,000
characters), a PDF goes to the model through `metered()` with `READ_SYSTEM` (facts only, at most 300 words, `UNREADABLE` owes nothing); no
model connected, an unreadable file or no credits leave it `unread` with the reason and no charge. `studio_project` adds `documents` (facts,
16,000 characters across them, newest first) and the project conversation's system line says to use them and name the source. Page:
`ui/ProjectDocuments.tsx` on `/projects/[code]#documents` (owner only). Tests: `projects/__tests__/documents.test.ts`. The SEO & GEO scan
still reads the site only: what a document should change in it waits on OPEN-ASKS Q2.

### Venture brief (2026-11-29, client in writing; design/39)

Migration 0119 `venture_briefs`, `venture_brief_proposals`. Acts `projects.editVentureBrief`, `projects.proposeVentureBrief` (the project
conversation's tool, draft), `projects.decideVentureBrief` (`acts/venture-brief.ts`, owner, `job.poster`), `projects.fillVentureBrief` (`acts/brief-fill.ts`, 2026-12-11: reads
the project's finished work once and proposes; an invited company reads the shared sections through `briefForMember`). A finished brand piece proposes its
name (`jobs.ts` `proposeBrandName`). Reads `venture-queries.ts`: the owner's whole brief, the holder's shared sections while it holds the job,
the model's text (project conversation through `projectContext`, every Pantara AI piece through `WorkRequest.venture`). Page:
`ui/VentureBrief.tsx` on the project page, `SharedBrief` on the job page for the holder. Tests: `projects/__tests__/venture-brief.test.ts`.

### Screens 2026-12-08 (PR #55)

`/projects` (`ui/ProjectsGrid`, `ProjectsPulse`, `list.css`, `look.ts`): the name and New project; invitations as cards above the list;
a toolbar with the company's own and the ones it is in as a segmented control, a search and the sort; the projects as ringed cards under a
heading with its count, each leading with its name and how far it is, its jobs as chips, the chain of its jobs and its worth at the foot;
a side column with the figures at a glance, how the projects' jobs do on the market (three cells and a few rows, counts only, nobody
named, the door to Business analytics at its foot) and recent Studio work. **Edit details** (`ui/EditDrawer`, `Brief`, `BriefFields`,
`Order`): ringed rows and chips, documents with state chips, no helper lines, its sections rising in as it opens. The project page's run
bar, venture brief and planned-sum lines lost their explainer sentences. Nothing in the acts or queries changed.

## 9. `studio` — §The Studio (11+5)

Acts: `studio.decompose(objective)` → engine port → `studio_plans` row (or `refused` with
reason; never invented jobs), `studio.editPlan` (rename, re-scope, re-price, split, merge,
delete, add, order, dependencies, criteria), `studio.post(planId, which: all|jobIds)` →
calls `jobs.post` per row and `projects.create` + dependencies in one transaction,
`studio.save`.
Queries: `planFor(id, company)`, `pricesFor(rows)` (from `prices.typicalPrice`, names the
sample), `couldDoItself(rows, company)` (company's worked fields).
Tests: a refusal returns a reason and zero rows; posting uses `jobs.post` (spy); prices
cite sample size and say "too thin" under n<3; plan survives reload.
Built 2026-10-14 (`studio.test.ts`, 6 tests): `core/ports/engine.ts` (port, `metered()`
wrapper: quote, debit, timeout, `engine_calls` row, refund unless answered, in its own
transactions so a refusal keeps its provenance), `core/engine/rules.ts` (the prototype's
cutter ported: two-term floor, one term of the trade, nearest-miss refusal that names the
written-up trades), `core/engine/claude.ts` (templates first, then the Messages API with
one tool and a validated, registry-filtered answer; without a key it refuses), acts
`studio.decompose` (prices rows through `prices.typicalPrice`, estimates cost and the
longest chain in weeks, marks what the company could do itself), `savePlan` (rename,
re-price, split, merge, delete, add, order, criteria; loop refused), `postPlan` (rows →
`writeJob`, the one job writer, with `job.posted`; project + dependencies in the same
transaction; unpriced rows refuse), `deletePlan`; pages `/studio`, `/studio/[id]`.
A swapped adapter (`jev` fake) is proven to be what the act calls.
Week 3 close 2026-10-26: a brief is cut to the plan's `studio_jobs` (Free 9, Operator 40, House no limit) with the act's
sentence naming what was left out, a saved plan past it is refused, and the post panel says when a plan is at it (Plans p2).
Since 2026-12-14 (client checklist, items 17-23) the cap counts a project's jobs, every plan in it together, and nothing is left out or
refused: `studio/locks.ts` `locksOf` works out on every read which rows are past it (posted rows count first, then the plan's order) and
says "Free holds 9 jobs a project, so 2 jobs are locked; Operator on Plans opens them." The cut asks the engine for the whole plan
(`LIMITS.rows` stays the hard ceiling); the board marks each locked card (`PlanCard.locked`, `BoardData.locks`); the map says "Locked"
and Run project leaves them out with the sentence and a link to Plans; `studio.postPlan` and `studio.quoteAiWork` refuse a locked row
(code `locked`); a template's summary lists them. An upgrade opens them at once, since nothing is stored.
2026-11-14: `studio.decompose` takes the conversation's brief (`__brief`, set by the server) and the budget to the engine and stores what
the cut rests on in `studio_plans.basis` (0083) and each row's `from`; the model call runs in the act's `prepare`, before its transaction,
for up to six minutes, and a cut that came back incomplete is refused with `cannot-cut-retry`, which leaves its card to press again
(design/19 §What a cut rests on). Tests: `studio.test.ts`, `core/engine/__tests__/basis.test.ts`.
Screens 2026-12-08 (PR #55): `/studio/[id]` (`ui/PlanHead`, `PlanBoard`, `PlanRail`, `HowCut`, `CutShapes`, `PlanPost`, `plan-page.css`)
has a light head with the plan's one next step and a figure strip; the jobs as ringed rows with their state and terms as chips in words;
the ways to cut it as tiles; a side column with what is ready to post, Pantara AI and the fields. Each row still names where its price came
from (`SampleLine`, now a "Price guide" box: the median and how many settled, in the field when the type is thin, the jobs behind it
linked; "only N settled, needs 3" when thin; "your own figure" beside a member's price; SPEC §The Studio · U3). The rest of the help sits
behind an "i" (`ui/Info`) or is gone; the template cards lost their line.

## 10. `directory` — §Finding a company (10+4)

Acts: `directory.shortlist`, `directory.unshortlist`, `directory.compare` (read),
`directory.inviteFromShortlist` → `jobs.invite`.
Queries: `companies(params, viewer)` honouring `in_directory` and visibility; filters
(field, location, size, score, availability, delivered recently); sort (delivery count,
score, recency); `deliveredBy(company)`; `mutuals(viewer, company)`; `suggestSuppliers(job)`
from confirmed work in that field, returns [] when none.
Tests: ordering never reads plan/subscription; suppliers empty rather than padded.
Week 3 fix 2026-10-25: a card's mutual count reads the viewer's `LINE` and the result's `OPEN_LINE`, the pair page's `mutualsWith` rule, so a direct or room-only job is never counted (QA W3-1).
Week 3 close 2026-10-26: shortlists are stored per member (`shortlists.person_id`; `shortlistOf(company, person, viewer)`), migration 0060 copying each company-wide list to every current member (SPEC l.234).
Built 2026-10-14 (`directory.test.ts`): `companies()` (one query: words, field, location,
size, score floor, available now, delivered within N days; sorts by deliveries, score,
recency, name; per result delivered count, last delivered, availability, companies in
common), `shortlistOf` (compare from the record: score components, deliveries, volume),
`suppliersFor(job)` (confirmed work in the field, same type first, nobody when none),
acts shortlist/unshortlist; `/directory` rewritten, `/directory/shortlist` with invite to
an open job through `jobs.invite`, supplier suggestions on the poster's open job page.
Week 3 close 2026-10-26: each card's name carries its face (`companiesPage` face).
Week 3 close 2026-10-26: `/directory`'s first page notes each company shown to a signed-in member of another company (`core/views.noteAppearances`, once a searcher a day, 0066; Plans p2).
Screens 2026-12-08 (PR #55): Companies' "How companies and jobs meet" keeps its three ways as titles with their doors (Open the Market, Your shortlist, Your posted jobs), each without its sentence; a card's score bar grows in once seen.
2026-12-11 (design/44 B17): the shortlist compares two to four companies (`directory/compare.ts`, `ui/CompareTable`), chosen in the address (`?compare=`), from the rows the viewer may already see.

## 11. `societies` — §Societies (14+7)

Acts: `societies.create`, `societies.setDoor`, `societies.apply` (auto-admit when door
evaluator says yes), `societies.decideApplication`, `societies.vote`, `societies.removeMember`,
`societies.transferRunning`, `societies.leave` (refused if last owner), `societies.post`
(→ `messages.send` in the society conversation), `societies.inviteCompany`.
Queries: `societies(viewer)`, `societyBySlug(viewer)` with `clearsDoor(viewer)` computed by
the same evaluator the act uses, `produced(society)` (confirmed jobs by members),
`roomJobs(society, viewer)`.
Events: `society.created`, `society.applied`, `society.admitted`, `society.refused`,
`society.left`, `society.transferred`.
Tests: door evaluators (5 kinds) share one function with the gauge; society-scoped job
invisible outside in the market query; ownerless refused.
Week 3 fix 2026-10-25: every member of a vote room votes from the room page, runners too, beside their Admit/Refuse (QA W3-6); `transferRunning` goes only to a live company, active or restricted, and never to the owner itself (`self`) (QA W3-7); Hand running over and Leave ask first (QA W3-8).
Week 3 close 2026-10-26: door kinds are one registry, `DOORS` in `doors.ts` (words, asks, judge, `auto`, `votes`, spec), read by the schema, the action, both door forms (`DoorFields`), the cards, the act's words and the vote paths; `doorParams` refuses a field door with no field or an unknown one (SPEC L326, Q14); a company belongs to as many societies as its plan's `rooms` cap allows, joined or created (Free 1, Operator 7, House no limit; `seatsFull` in create, apply and every admit, counted under a lock on the company's row; the card and the door say it in place of Apply; a deciding vote for a full applicant is kept and the application waits, the queue and the applicant's door saying why, until a seat is free; Plans p3); a refusal stands until a runner invites or the door changes, in the act, the card and the notice (`refusalStands`, SPEC L313); `societies.setRole` lets the owner make and unmake admins (Make admin / Make member on the roster, SPEC L331); produced counts work confirmed since each member joined (SPEC L320); invite takes `LIVE_STATES` as readmit does and both refusals name the company (Q15); the vote door's counts say "1 vote" (0067 fixes the door's description); `suggestedRooms` and `ui/Suggested` put rooms in the chosen fields on /start's last step (Milestones p1 §5).
Screens 2026-12-07 and 2026-12-08 (PR #55):
- **List (`/societies`):** a how-to-join filter with counts and a search, both filtering in the browser (`ui/Finder`); each card with a
  "To join" box (`ui/JoinBox`: the rule in words with its mark, "You qualify" when the reader clears it, else what they still need on its
  own line: a score as a bar towards the bar, anything else in a few words, "Not accepted" for a standing refusal); a right column with the
  figures at a glance, open jobs per society and recent activity (`ui/Glance`, from `roomTrail`). The 2026-11-28 door list (`DoorKinds`)
  and the "behind" panel are gone.
- **A society (`/societies/[slug]`):** a head card (`ui/RoomHero`: cover, sign, name, owner, purpose, figures, then the To join box or the
  member's actions; a refused or removed reader reads the door's own `says` and `wouldPass` there), the conversation and jobs in the main
  column, and vote, applications, members, Who can join and Invite a company in the side column. Every form, act, gate and confirm is
  unchanged.
- **New society (`/societies/new`):** one card with the name, address and purpose; who can join as tiles in the list's words
  (`ui/DoorPick`, `joinRule`), with only the picked door's setting under them; the votes' help behind an "i"; "Create society". The
  door's kind and setting post as before.
- **Words:** "room" reads "society" and "door" reads "To join" on these screens; three labels changed ("Post a job to this society", "You
  run this society", role "Owner"). Sentences written in `doors.ts` still say "room" (e.g. "The room refused you", `AFTER_REFUSAL`) and
  show on a society's head. Removed files: `Behind`, `DoorKinds`, `Trail`, `DoorPanel`; new: `Finder`, `Glance`, `JoinBox`, `DoorPick`,
  `type.ts`. DEVIATIONS 2026-12-08.

## 12. `messages` — §Messages (11+7)

Read state is per person since 2026-11-11 (0079 `conversation_reads`; SPEC L339, L355): reading or writing in a thread marks it read for
that person only; a person who never opened a thread reads from when they joined the company. The company's own `last_read_at` still
moves on any colleague's read, because it is what the other side's "seen" receipt shows.

Acts: `messages.open(toCompany)` (reads recipient `contact_rule`; `worked_with` is a
query over confirmed jobs; otherwise the first message is `held`), `messages.send`,
`messages.read`, `messages.attach`, `messages.mute`, `messages.archive`, `messages.report`,
`messages.respondToRequest`, `messages.toJob(conversation)` (→ `jobs.post` with terms
carried), `messages.releaseHeld` (listener when the recipient opens up).
Queries: `conversations(company)` with unread counts, `thread(id, company)`, `search(q,
company)` (owner only), `requests(company)`.
Events: `conversation.opened`, `message.sent`, `message.held`, `message.released`,
`request.made`, `request.decided`. Listener on `job.accepted` creates the job room with both
parties.
Tests: contact rule enforced in the act (not display); held then released on rule change;
unread accurate after `read` act; job room created on accept.
Week 3 fix 2026-10-25: `messages.toJob` refuses a company that cannot take work with `jobs.post`'s own wording (`CANNOT_TAKE_WORK` in `jobs/schema`, used by accept and move too; `bad-company`) (QA W3-12a).
Week 3 close 2026-10-26: `messages.toJob` takes `paymentTerms` from the same fields as Post work (`jobs/ui/PaymentTermsFields`, `jobs/form` `termsFrom`) and `writeJob` holds them to the posting rules (Spec l.343, l.147); the thread header shows `CANNOT_TAKE_WORK` in place of "Cut a job from this" when the other company is not active (F11); the Outside tab (`/inbox?view=outside`, count from `heldForMe`) lists `heldFor(company)` a page of 50 at a time (`?held=` older) with `messages.release` (delivered into the thread) and `messages.dismiss` (`dismissed_at`: never released later, still held to its sender) (Scope p8 fig 8; Spec l.346, l.354); Book a call: `messages.bookCall` / `answerCall` (decline may suggest another time, a new row with `replaces`) / `cancelCall` on `calls`, a `call` kind in `waitingOn` and /inbox/requests, `call.*` notices, and `/call/[id]` (`callFor`) readable by the two companies only, a refusal naming nothing for anyone else (Scope p8 fig 8; prototype call page).
Week 3 close 2026-10-26: the thread header's names carry their faces (`thread` members face).
Screens 2026-12-08 (PR #55): `/inbox/requests` shows each request as a card (`ui/inbox/RequestCard`: state chips, the ask and who in the
title with the person and the time under it, their words, then the answer buttons), with what was sent and what was answered in a side
column; the Inbox's Requests pane (`RequestsPane`, `WaitingCards`) draws the same cards. Outside (`OutsidePane`) is the same card per held
message: Held and Attachment as chips, the company, the person and the time, the message, Release it (brand) and Dismiss; the head
carries the count (when one page holds them all) and "Who may reach you" (to `/settings#privacy`); Latest and Older page it. The paragraph
on what release and dismiss do, and the line under the pane's name, are gone. `messages.release` and `messages.dismiss` are unchanged.

## 13. `feed` — §The feed (8+5)

Acts: `feed.post` (rate-limited), `feed.reply`, `feed.like`, `feed.unlike`, `feed.quote`,
`feed.offer(post)` → `requests(kind='offer')` to the poster, `feed.edit`, `feed.delete`
(soft; replies stay coherent), `feed.follow(topic)`, `feed.unfollow`, `feed.report`.
Queries: `feed(lens: all|following|topic, viewer)`, `post(id)`.
Tests: rate limit; deleted post leaves replies readable with a tombstone; offer arrives
as a request.
Week 3 fix 2026-10-25: `feed.delete`, an upheld post report and an upheld appeal remove or restore a post only through `core/posts.setPostRemoved`, so a root's `reply_count` is its live replies; `feed.delete` emits and says Deleted only when it changed the post, so a second delete at once is refused `not-found`; migration 0058 recounts every root whose stored count differs from its live replies (QA W3-9).
Week 3 close 2026-10-26: `/wire` and `/wire/[id]` read signed out (public route; every act asks to sign in; a stranger reads the company, not the person's name; carried jobs through `visibleTo(null)`), a post's link previews with its text (Scope p8; Spec l.365; Q24); a thread's Replies count is its live replies (Q29).
Week 3 close review 2026-10-26: signed out or signed in from another company, `feed` `base` and the reply peeks in `wireExtras` read only companies whose state is active (`readable`: operators still read it; a suspended company's people, signed in without a company, read the public Wire), so a not-active company's post page is not found. `ReplyPeek` carries no person's name. For any other reader a quote of such a post reads "a post that is not public" (`quote_hidden`, its words and name nulled), `lensCounts` counts active companies' posts only, and `reply_count` (and so "The other N replies") counts the live replies that reader can read.

Week 3 close QA2 2026-10-26: the thread header's call, Cut a job and More wrap under the title on a phone, More's menu hanging from the header's right edge; the message history is a labelled region in the tab order (axe scrollable-region-focusable); the call page names who asked once when the person and the company share a name; the network map's "vouches, dotted" counts every line drawn dotted (a vouched pair with an unticked job too); Smallest job is a number field, and a value that is not a number reads "Smallest job must be a number" (`smallestJob`) instead of being dropped silently; the pair page's audience setting says an opened page shows its concentration.

## 14. `network` — §The network (9+6)

Acts: `network.askIntroduction(via, to)` → request to `via`; `network.setAvailability`;
`network.export` (CSV).
Queries: `mapFor(company, filters)` from the materialised edges, no cache of a first
result; `reach(company, depth≤3)`; `shortestPath(a, b)`; `gaps(company)` (fields with no
edge); `availableNow(field)`.
Tests: edges from accepted jobs (settled counted separately); vouch edge flagged dotted; path bounded.
Week 3 fix 2026-10-25: `askIntroduction` checks the middle party's line to the target over `OPEN_LINE`, the map's rule, so a private link is refused as no link (`no-path`) (QA W3-3); the availability form and its sentence name where it shows: the directory, Available now, supplier lists, if the company is listed (QA W3-10d).
Week 3 close 2026-10-26: reach by plan (`reach_depth` Free 1, Operator 2, House 3; `shortestPath(a, b, maxHops)`) said as the plan table says it (`reachWords`); `routes.ts` draws "How do I reach this person?" through work, then confirmed vouches, then shared societies (no company follows exist), within the plan's introductions, each kind of link read as distinct pairs in id order under its cap, never through a company with `hide_connections` (also kept out of `OPEN_LINE`, so reach, paths, mutuals and introductions obey it), with what the two have in common, the target's contact rule and, with no route, its rooms and fields; `askIntroduction` asks over any of those links and counts against `intro_monthly` (Free none, Operator 10, House no limit; calendar month UTC; refusals `plan`, `cap`); `/network/export` needs `export_network` (Operator, House) and answers 403 with the reason; a vouched pair stays dotted until a job both ticked; the smallest-job filter carries a currency (Plans p3-p4; SPEC l.124-128; Q23).
Week 3 close review 2026-10-26: `reach` walks on only through active companies, as `routesTo` does (one that is not active is still named as the viewer's own counterparty), so the map's "two introductions away" and the path finder agree.
Built 2026-10-14 (`network.test.ts`): `edgesFor` (solid from accepted jobs with
filters; dotted from confirmed vouches), `reach` (recursive CTE over the same accepted-job lines, ≤3 hops, 500 rows),
`shortestPath` (≤6 hops, real jobs only), `gaps`, `availableNow`; acts `askIntroduction`
(middle party must be a counterparty of both; a request in their inbox; accepted → a
three-party room via messages) and `setAvailability`; `/network` (lines, reach, path
finder, gaps, availability) and `/network/export` CSV. A drawn map is week 4 polish; the
materialised edges view is unnecessary at this scale (one CTE per page).
Week 3 close 2026-10-26: each company card on the Network carries its face (`edgesFor` face).
Scans 2026-12-12 (client status 2026-12-07, "Network: scans for suppliers, partners and opportunities"; `scan.test.ts`): act
`network.scan` (tier draft, its own budget of 20 a day) keeps one `network_scans` row, the newest five per company. `scanFor`
(`scan-queries.ts`) reads only rows, nothing generated. What the company does: fields its record lists and fields it delivered work in.
What it buys: fields it posted jobs in this year and the fields its record says it is looking for. Against those it finds four kinds:
- **suppliers**: do what it buys, by confirmed deliveries, then by their listing;
- **buyers**: posted openly in, or are looking for, what it does;
- **partners**: both;
- **open jobs**: in its fields, that any member can see and take and it has not answered.

Every kind leaves out raises (CP), direct offers, demo companies, companies outside the directory, and the member's own companies. Each
finding keeps its reasons: deliveries, posts, listings, steps away and through whom (as far as the plan reaches), shared counterparties
over work anyone could see (`OPEN_LINE`), and whether the company says it is free now. `scanView` reads it again on every show: a
company that left the directory or closed, or a job no longer open, drops out. A company that now hides its fields from this viewer is no
longer quoted on them, and if it was found only on its listing it drops out. Each finding not in the scan before is marked New. On
`/network` the panel sits under the door. A company two or three steps out links to the path finder, where the introduction is asked
for.
After the live check 2026-12-12: at most two open jobs from one poster (`PER_POSTER`), so one busy poster does not fill the list, and a
reason names three fields and counts the rest ("A, B, C and 3 more"; four are named in full).
Weekly scans 2026-12-12 (always-on monitoring, "recurring checks beyond these two"; `scan-weekly.test.ts`): act `network.watchScans(on)`
(tier commit) keeps one `network_watches` row per company, holding the member who switched it on, who is the one told. The hourly
`network.watch` job (schedule "55 * * * *", `jobs.ts`) claims each due row and moves it on a week before scanning, so a failed scan
waits a week. It scans as that member and keeps the scan marked `weekly`. It notifies (`network.scan_found`, category system) only
when the scan found something the scan before it did not, whether that scan was weekly or pressed by hand. It ends when that member has
left or the company is no longer active. All plans; on `/network` the switch sits under the scan's heading.

## 15. `pairs` — §Two companies together (7+4)

Acts: `pairs.openTo(audience)`.
Queries: `pair(a, b, viewer)`: every job between them, counts, period, largest, handed
back, who waits on whom, concentration (share of each side's confirmed volume that is with
the other), readable only by the parties unless opened.
Routes: `/with/[handle]`. Every surface naming both companies links here (record, network,
job page, conversation header) — a component `PairLink` used in all four, with a test that
greps for it.
Built 2026-10-14: `pair()` (one query: jobs both ways, counts, period, largest, handed
back, who waits on whom, concentration per side, vouch state; readable by the parties,
operators, or per `pair_access`), act `pairs.openTo`, `/with/[handle]` (+`?of=` for an
opened pair), `PairLink` on the record, network, job page and conversation header
(grep test).
Week 3 close 2026-10-26: an outsider to `/with/<handle>?of=` gets no page until both sides open it (`pair-page.test.ts`, SPEC l.424); `Alone` names a line by its jobs, not its dash.
Week 3 close 2026-10-26: both names in the pair page's title carry their faces (`pair` me/other face).
Week 3 close 2026-10-26: to a third party the concentration (the pair's volume and each side's total) counts only the jobs `visibleTo` it, as the volume line does, so a private direct job never shows in the share; parties and operators keep the full figures (pair08).

## 16. `money` — SCOPE p4, p7 (08 has the design)

Acts: `money.createHold(job)` (on post or on accept per terms), `money.fundHold` (rail
checkout), `money.release` (listener on `job.confirmed`), `money.refund` (withdraw/expire
with funds), `money.decideDispute(release|refund|split, reason)` (operator),
`money.addPayoutDestination`, `money.requestPayout`, `money.issueInvoice` (listener on
`job.paid`), `money.export`.
Queries: `dashboard(company)` (owed, owing, held, settled — each opening the jobs behind
it), `invoices(company)`, `payouts(company)`.
Jobs: `rails.reconcile` (hourly), `payouts.send`, `invoices.render` (PDF).
Routes: `/money`, `/money/[view]`, `/money/invoices/[number]`, `/api/webhooks/[rail]`.
Tests: ledger always balances; release only after both confirmations; webhook idempotent
by `event_id`; dispute freezes.
Built 2026-10-14 (`money.test.ts`, 6 tests): port `core/ports/rail.ts` (`manual`;
`stripe` over the REST API with Checkout, Transfers, Refunds and webhook signature
verification, run on a Stripe sandbox 2026-12-11), `acts/ledger.ts` (`book()` refuses
a ref that does not sum to zero; `ledger_balances` view asserted after every money test),
`events.ts` listeners (hold on `job.posted`/`job.accepted` per terms; release intent on
`job.confirmed`; refund or cancel on hand back/withdraw/expire; freeze on dispute),
acts `money.fundHold`, `confirmReceipt`, `recordRelease`, `recordRefund`, `decideDispute`
(release/refund/split with reason; split must fit), `addPayoutDestination`,
`removePayoutDestination`, `requestPayout` (own currency, available balance only),
`recordPayout`; jobs `money.release`, `money.refund` (call the rail after commit; manual
waits for an operator), `rails.process`, `rails.reconcile`; `/api/webhooks/stripe` (store
first, idempotent, never 500); pages `/money` (four positions opening the holds behind
them, funding, payouts, invoices), `/money/invoices/[number]` (printable), `/ops/money`.
`job.paid` and the invoices are written only when the rail's reference is stored (13 A5).
Not yet: PDF rendering job (the invoice page prints).
Built 2026-12-11: the payee's Stripe account (`acts/connect.ts`, `core/ports/connect.ts`, `/api/stripe/return`; design/08 §A payee's Stripe account).
Screens 2026-12-07 and 2026-12-08 (PR #55). `/money` has four tabs (`ui/money/Tabs`: Overview, Payouts, Invoices, How it works):
- **Overview:** two columns. Left: You owe and Confirm delivery as job cards (the job's own picture face beside the payment details;
  `money-queries` `fieldsFor` also selects `jobs.card_bg`), Coming to you as one card whose stages filter its rows (`ComingBook`), then
  Payments. Right: a balance card, in and out by month (`InOut`), what Pantara holds and the refunds (`Side`). The "Room for another job" panel and the folded
  breakdown are gone (`Breakdown`, `StateRows`, `WhereItIs`, `Closing` removed); `/money/held` and the other views stay reachable by address.
- **How to pay:** once a transfer's details are given, three numbered steps (send exactly X, to this account or address, with this
  reference), each with Copy, in place of "Send USDC with memo …"; "Show the payment details again" is gone for transfers. The USDC address
  is read as `fundHold` reads it (`env().USDC_TREASURY_ADDRESS`, else `platformText("usdc_address")`).
- **Invoices:** All, Sent, Received, a search, rows by month, the picked invoice drawn as its paper with its PDF and its page
  (`InvoiceBook`). **Payouts:** the balance and the payout form in one card, accounts and past requests beside it. **How it works:** four
  stops with a card / bank transfer / USDC switch, the last payment as a receipt, cards by currency (`Journey`, `Cascade`, `PaidInWhat`).
- **The seven views** (`/money/[view]`: owed, owing, held, settled, Paid in what, The cascade, Still to come; `ui/money/MoneyView`,
  `ViewBook`, `ViewParts`): the view's name and its total, the seven as Money's sliding segmented strip, then the jobs behind the figure as
  rows in one ringed card with a filter per kind and each row's reason a short chip ("Needs your tick", "Work under way"; `reasons.ts`),
  and an At a glance side card with the four states and, with more than one currency, the figure by currency. The sentence headings and
  subs are gone. Every figure still opens the jobs behind it.

## 17. `prices` — §Prices and market data (8+5)

Acts: `prices.saveView`, `prices.deleteView`, `prices.setAlert`, `prices.removeAlert`,
`prices.export`.
Queries: `stats(field?, period?, size?)` from `price_stats_daily` + live query for the
sample; `jobsBehind(figure)`; `typicalPrice(field)` → `{p50, n, thin: n<3}`.
Jobs: `prices.recompute` on `job.confirmed`/`job.paid`; `alerts.evaluate` hourly.
Tests: figure names its sample; thin sample says so; alert fires once per crossing.
Built 2026-10-14 (`stats.test.ts`, `prices.test.ts`): migration 0007 (price_views,
price_alerts, price_stats_daily, subscriptions, plan caps, visibility_scans); `stats()`
live from confirmed jobs (n, p25/p50/p75, median hours to accept, sample codes; thin
under three), `jobsBehind`, `movement` from daily snapshots (`prices.snapshot` after each
settlement and nightly), `alerts.evaluate` hourly firing once per crossing and re-arming;
acts saveView/deleteView/setAlert/removeAlert; `/prices` (+ carry a price into
`/jobs/new?price=&field=`), `/prices/export` CSV.
Screens 2026-12-08 (PR #55): `/prices` opens on a figure strip (`ui/Door`, `Figures`: the median "from N settled jobs" or "None, too few
to say", settled in N days, priced fields, open on the market, each a door to its part) with Price a job from this; the period as a
segmented strip; the spread in one card (`Spread`); what each field pays as a card per field (`FieldDetail`: the median, "Read from N
settled jobs" linking the jobs behind it, the middle half, the time to take, the price carried into Post a job), fields with too few in a
"Too few to say" list; a side column (`Side`) with the alerts (each with its figure now, or "too few to say"), saved views and What it
cannot tell you (`Limits`, each reason behind an "i"). The "Jump to" row of pills under the head (`Jumps`) is gone; the side column holds
the parts it jumped to. Every figure still names its sample.

## 18. `assistant` — §The assistant (11+6)

Acts: `assistant.ask(thread, question)` → engine port with tool access to read-only
queries; every answer stores `sources` (row ids) and an `engine_calls` row; cost shown
before commit (`assistant.quote` returns credits; `ask` refuses if balance short);
`assistant.decompose` → `studio.decompose`; `assistant.postPlan` → `studio.post` (never
a mock); `assistant.draftJob` → returns a draft for the form.
Queries: `threads(company)`, `thread(id, company)` (owner only).
Tests: thin record → refusal (a test with an empty DB asserts `outcome='refused'`);
sources non-empty on every answered turn; another company's thread is a 404.
Built 2026-10-14 (`assistant.test.ts`): the port gains `answer(req)` with read-only
tools (`assistant/tools.ts`: my_deliveries, my_money, my_score, market_prices, company,
compare, suppliers_for_field, search — the asking company is injected, never chosen;
each result says whether it is thin); `core/engine/answer-rules.ts` maps fixed question
shapes to tools and refuses by name or when the tool is thin; the Claude adapter runs a
bounded tool-use loop and falls back to the rules without a key; `assistant.ask` meters
("answer" = 1 credit, refunded on refusal), downgrades an answer with zero sources to a
refusal, stores member/assistant turns with sources and the `engine_calls` id; threads
are per person per company; `/assistant`, `/assistant/[id]`. Decompose/post go through
the Studio (linked), never a second path.
Screen help, 2026-10-15: `assistant/guide.ts` holds one entry per screen (name, what it is
for, what you can do, state words, where next); a test walks `src/app` and fails on a page
without one. `screen_help` is a tool like the others; `answer-rules` answers "what can I do
here" from the screen the question came from (`AnswerRequest.screen`, the `?about=` path the
"Ask about this page" door in the frame carries) or a screen named in words ("the inbox
page"); the act meters such questions as kind `help`, which has no price, so they are free
and still leave an `engine_calls` row. `/assistant?about=<path>` shows the guide card before
the form, to operators too (no company needed to read it).
Plain words, 2026-10-15: tools `waiting_on_me` (work list moves + holds to fund),
`job_status` (one job by code, or the job the question came from, with what happens next for
the asker) and `cut_objective` (the Studio's `decompose` act, so the assistant decomposes
through the same act and its credits; the ask is kind `cut`, unpriced); `guideByTask` answers
"how do I …" with the screen that offers it; synonyms (earned, charge, what do I need to do);
the thread stores `screen` (migration 0012) so follow-ups stay about the page.
Week 3 close review 2026-10-26: `/call/:id` (A call) has its entry.

## 19. `race` — SCOPE §08.1 (prototype behaviour)

Opt-in per company (`race_opt_in` on companies; default off = "optional for users").
Queries: four boards from real rows: height (confirmed jobs), breadth (distinct fields
delivered), flow (paid volume per currency), chain (projects completed as holder). Earned
faces at 75/125/200 confirmed jobs. No acts except `race.optIn/optOut`.
Tests: a company with no confirmed work has no rank; only counterparty confirmations move it.
Week 3 close 2026-10-26: each board in the prototype's shape: Height a podium and the field with "Discount repeat clients" (`?w=1`, the k-th job for one client counts 1/k), Breadth a grid of company × field (a table, scrolls in its own box), Flow a river, Chain a ladder of projects (filled finished, hollow running); each chip shows its leader's figure; a board opens 12, 36, 120, all (`?more=`, any other step refused by name). Chain counts finished projects (every live step confirmed or paid), a running one only between equals. Flow is `holds.payee_minor` of released holds the rail confirmed, paid to the holder, per currency (`?cur=`), never converted. Faces Iron/Verdigris/Gold. Demo companies are opted in (seed, 0064).
Week 3 close QA 2026-10-26: a Breadth cell's figure takes `inkOn(hue_solid)` (ink or white, 4.52:1 at least on the thirteen hues); the Faces panel no longer fades a row nobody wears, only its mark (axe colour-contrast; `race-shapes.test.tsx`).

## 20. `premium` — SCOPE §08.1 (prototype's plans, purchasable, unlocking, credits)

Acts: `premium.subscribe(plan)` → rail checkout, `premium.cancel`, `premium.changePlan`;
listener on rail webhook activates. Credits: monthly grant job; `credits.spend(kind)` is
called by the engine port wrapper before every call and refuses with the price shown.
Queries: `planFor(company)`, `capsFor(company)`, `credits(company)`.
Gates: caps (open jobs, projects, rooms, reach depth) enforced in `may` rules reading
`capsFor`; never a `?preview` bypass; the three prototype tier-gated surfaces (SEO & GEO
scan, deeper network reach, assistant credits) read the same.
Tests: a Standard company hitting a cap is refused with the cap named; plan change takes
effect on the next request (no cached page).
Built 2026-10-14 (`premium.test.ts`): `core/plans.ts` (`planFor` read fresh every
time; `underCap` refuses naming the plan and the cap) applied in `writeJob` (open jobs),
`createProject` (projects) and `societies.create` (rooms); plans seeded Standard (free,
360 credits, 10/3/2), Operator (£48, 2,000, 50/20/10), House (£320, 12,000, 500/200/100)
from the prototype's prices; acts `premium.subscribe` (rail checkout or a manual
reference; the plan column moves only when the payment is confirmed),
`premium.cancel`, `admin.activateSubscription` (operator, audited; also the webhook's
path later); `/premium`; pending plan payments in `/ops/money`.
2026-12-11 (design/44 B13): `/premium` is public; signed out it shows the plans, the comparison and the questions, and each card joins.
2026-10-23 (pantara1 parity, reads only): `/premium` adds the line "Money buys capacity. It cannot buy a better place in
anything anybody sees", bars for each cap you are against with the next plan's cap on the same axis (`ui/Ceiling`), "What
each plan allows" as one log axis per cap with every plan's dot and your own tick (`ui/Ladder`, `#ladder`), the credit pool by
kind (`#credits`, `creditUse`), and the eight moves money never buys; a fee that is the same on every plan is said once under
the cards instead of on each.
Week 3 close 2026-10-26: the plan table of Pantara-Plans.pdf p1–p2 (0065): `standard` is named Free everywhere; caps gain
`searches`, `studio_jobs`, `templates` and features `instant_alerts`, `look_counts`, `more_filters` (`core/plan-shape`); the
projects cap counts open projects only (`openProjectsOf`: a job of it still open, the PDF's "open blocks"); ops settings take
"no limit" for open jobs and projects; the cards list every row of the table (`plan-table.test.ts`).
Of the 2026-10-23 additions above, only the cap bars (`Ceiling`, inside Your plan) are still drawn; the "Money buys capacity" line, the
`Ladder` and the eight moves (`NeverForSale`, no longer rendered) are off the page, which is as design/11 "Plans" (2026-11-28, 2026-12-01) says.
Screens 2026-12-07 and 2026-12-08 (PR #55): the investor comparison (`ui/Stage`, For investors) carries every row of the Capital Tab
document, in groups; the five features not built (thesis matching, past investments, open calls, history and analytics, alerts when a
backed company posts again) sit under "Coming soon" with outlined ticks. The credits card (`CreditsPanel`) says "Spent this month" once and
its price table fills the panel; its ring sweeps in once seen. The questions (`ui/Faq`, `questions.ts` `QuestionTopic`) are three topic
cards (paying for a plan, what a plan gives, what is the same on every plan), one answer open at a time.

## 21. `seo` — SCOPE §08.1 "Business analysis for corporate profiles … proposes solutions as bricks or blocks"

Acts: `seo.scan(markets)` → job → engine port `analyseVisibility` (web fetch of the
company's public footprint + search presence; stored as findings), `seo.postProposed`
→ `studio.post`. Costs credits. Template and automation level refined with the client
(SCOPE §08.1).
Tests: scan produces findings rows or a plain failure; proposed jobs go through the one
posting act.
Built 2026-10-14 (`seo.test.ts`): `analyse.ts` (allowlisted bounded fetch: public hosts
only, 10 s, 1 MB; facts extracted from the HTML; a twelve-point checklist, the last two, `https` (with the
certificate's days left) and `speed` (time until the page starts answering, over 1.8 s fails and is asked once more first), measured by
the fetch since 2026-12-10. Since 2026-12-12 (tester: expired.badssl.com failed the whole scan; "Speed" read as page load) a certificate
a browser would refuse (expired, self-signed, for another address, untrusted issuer) no longer fails the scan: the website check alone
(`fetchSite(url, { certs: "report" })`) reads the page once more without trusting it, `https` fails saying which fault a visitor is warned
about, and every other check still runs; the Studio's page reader keeps refusing such a page. `speed` is said as the server's response
(time to first byte, "Phone and server response" area), never as page load, which is not measured. Since 2026-12-12 (call 2026-12-07: "more thorough completion
checks … for business information") a fourteen-point checklist: `contact` (a mailto: or tel: link, or an email address or phone number in the
words a visitor reads, or a link to a contact page, as large sites keep their details there) and `business` (schema.org JSON-LD naming an Organization or LocalBusiness, with whether it gives the address and
phone) on every scan; and when the site's host is the website on the scanning company's Pantara profile (`isOwnSite`), `name` (the profile's
name, its legal suffix, case and punctuation aside, in the page's words, title, site name or structured data) and `place` (the profile's
town, when one is set). All four are the "Business information" area, which "Local customers" leads with; a scan stored before has no
`contact`/`orgs` facts and is not judged on them; proposals only
for what failed, grouped by the field that fixes them), act `seo.scan` (included on paid
plans, else 12 credits through the engine wrapper; one scan at a time, twenty a day per company since 2026-12-12, five before) → job `seo.scan`
(findings + score + proposals stored; a failed fetch is stored plainly; since 2026-11-24 the scan starts the moment it is asked for,
after the act commits, the queued job being the backstop, is claimed atomically so only one runner runs it (a claim older than five
minutes may be taken again), and keeps its step on the row, which the page's bar follows instead of a timer: client call 2026-11-24, "4%
then completed"), act
`seo.postProposed` (→ `writeJob` with `job.posted`, a project when more than one, under
the open-jobs cap), `/seo/site`. Markets are stored for the search-presence step, which lands
with the client's choice of engines (SCOPE §08.1 "refined with the client").
Weekly site check 2026-12-10 (call 2026-12-07, always-on monitoring): `seo.watchSite` switches one checked site to a weekly check (House,
three sites a company; its markets are the last check's), shown as "Weekly check" on `/seo/site`. The hourly job `seo.watch`
(`runWatches`) starts each due scan as its member's, marked `weekly`. A weekly scan sends no "ready" mail: it is compared with the site's
last finished check (`seo/watch.ts` `changeOf`) and speaks only when a check broke or came right, or when the site could not be read. It
ends when the member left the company, or when the plan has no scans (said once). Tests: `seo/__tests__/watch.test.ts`.
Both weekly switches also sit on the project they fit, 2026-12-11 (design/35 Monitoring).
Screens 2026-12-08 (PR #55): AI answers (`/seo/ai`; `ui/AiRun`, `AiFigures`, `AiFindings`, `AiEvidence`, `AiHistory`, `AiSide`, `AiSetup`,
`ai-ui`, replacing most of `AiAnswers`) has Report and Setup tabs. The report: four figure tiles (the rest folded under them), who the
engines name as a ranked share with the tone about you as a bar (`#ai-share`), each engine on its own, findings as cards, the answers as
cards; every figure is a press that keeps the answers behind it (GEO spec §44). Its side column holds how far the run holds, the sites the
answers cite, the topics, how steady repeat answers are, brands named but not tracked, and the report's sharing; past runs and quality sit
there too. What a figure counts and the methodology the query writes are behind an "i". SEO & GEO's failed-scan and unchecked-market lines
are gone. The Report tab has no local data (no run in the dev seed), so its layout is checked by type and unit tests only.

Starter kit for a new business, 2026-12-15 (Checklist 25): the Studio's empty screen offers, beside the check, "Start my business for
real: a brand, a website, a Google profile and a payment link", which fills the box with `STARTER_KIT` (`agent/next.ts`) for the member to
finish with what the business is. The brand, the website and the draft Google Business Profile are pieces Pantara AI makes (`makePiece`;
the website shared at its own link when the member asks); the payment link is `money.makePaymentLink` (design/08 Payment links).

Business check, 2026-12-15 (Checklist 25, "the first session makes something real"): `seo.businessCheck` (`acts/check.ts`) runs, for one
site, the website scan (`startScan`, shared with `seo.scan`), the Google listing and its reviews (`seo.googleCheck`, the Places API through
`core/ports/places.ts`, `GOOGLE_PLACES_KEY`; unset, the part says Google is not connected) and an AI answers run (the business set as the
target and three first questions written from its trade and town where none are, `ensureTarget`/`ensurePrompts`). A company's first check
is free on every plan (user 2026-12-15): its run is `ai_vis_runs.free`, asked at weight 0, so no credit moves and none comes back; later
checks are House's, as the scan. Its scan's ready mail opens the check, not `/seo/site`. Kept in `business_checks` (0149). `/seo/check` starts one, `/seo/check/[id]` reads it (`check-queries.ts`,
`ui/BusinessCheck`): Website, Google profile, Reviews and AI answers, each problem with a Fix it that opens the Studio with its ask filled in
(`/studio?ask=`, never sent). The Studio offers it first on its empty screen to a company that has not had one, and as the tool
`seo_businessCheck`. Pure parts: `google-check.ts` (`ownListing`: the listing whose website is the business's, else its name;
`googleFindings`: open, website, phone, hours, three photos, ten reviews, 4.0 stars, a review in 90 days). Tests: `business-check.test.tsx`.

## 22. `notifications` — §Notifications (6+5)

Acts: `notifications.read`, `notifications.readAll`, `notifications.setPref(category,
product, email: each|digest|off)`.
Queries: `inbox(person)` with unread, `unreadCount`.
Jobs: `notifications.digest` (hourly batches `digest` prefs into one mail),
`notifications.mail` (each).
Categories: `jobs`, `messages`, `vouches`, `societies`, `projects`, `money`, `security`,
`system`. Security cannot be turned off.
Tests: every act that should notify does so through `notify()` (grep: no direct insert
into `notifications` outside core); every notification has an `href` that resolves (test
fetches it as the recipient).
Built 2026-10-14: acts `notifications.read` (returns the href), `readAll`, `setPref`
(security refused when turned off), queries `inbox`, `prefsOf`, job
`notifications.digest` (hourly schedule; one `digest` mail per person for rows not yet
emailed), `/notifications`, Settings → Notifications. `src/registry/jobs.ts` is the
composition root the cron route and `scripts/worker.ts` import.

## 23. `search` — §Search (4+4)

Queries: `search(q, viewer, filters{kinds, field, date, state, society})` → grouped results
ranked by `ts_rank`, visibility predicates identical to each module's own query (the
test runs both and asserts the search never returns an id the module query would not).
Routes: `/search`, and the ⌘K switcher calls it.
Built 2026-10-14 (`search.test.ts`): `search(q, viewer, filters)` over companies (listed,
active), jobs (the market's `visibleTo`, incl. society scope), societies and the
searcher's own non-held messages, ranked by `ts_rank`, grouped; filters kind, field,
since, state, inside one society. The parity test asserts no job or company id comes back
that the owning module's query would not return for the same viewer. `/search`.
Week 3 close 2026-10-26: `/search` notes the companies it shows to a signed-in member of another company (`core/views.noteAppearances`, once a searcher a day, 0066; Plans p2 "your views and searches over time").

## 24. `moderation` — §Administration · 4, §Company record · 11–12, §Feed · 7, §Messages · 11

Acts: `moderation.report(kind, subject, reason, evidence)`, `moderation.appeal`,
`moderation.take(report)`, `moderation.decide(report, decision, reason)`,
`moderation.decideAppeal`.
Queries: `queue(filters)` (operator), `myReports(company)`, `myAppeals(company)`.
Tests: reporter can follow state; every decision writes `admin_actions`.
Built 2026-10-14 (`moderation.test.ts`, `week-4.spec.ts`): `reportCompany`, `appeal`,
`decideAppeal` here; `takeReport`/`decideReport` live in `admin`. A report carries
`subject_company_id` (migration 0008): an upheld decision notifies that company's owners
and managers (`core/notifyCompany`) and `myCases` lists it as "against" so `/help` can show
it with the report id to appeal. Found by the moderation journey: before this the author
of a removed post was never told.
Week 3 close 2026-10-26: `moderation.appeal` is the owner's (`company.record`); `suspendedToAppeal` lists the suspended companies a person owns (Spec l.35).
Week 3 close 2026-10-26: an upheld report on a conversation takes 5 off the reported company's Trust Score for a year (records rules 4); upholding its appeal gives it back; Trust & Safety's rules say so (Capital Tab p4).

## 25. `admin` — §Administration (8+6), §Help and support (4+2)

Acts: `admin.clearFault`, `admin.markFaultSeen`, `admin.setMemberState(company, state,
reason)`, `admin.makeInviteLink(cap, note)`, `admin.revokeInviteLink`, `admin.confirmIdentity`,
`admin.editField/JobType/Plan`, `support.openTicket` (from any screen, with the fault code
attached), `support.reply`.
Queries: `faults(newest)`, `faultByCode`, `hostSettings()` (which env vars are missing),
`dbReachable()` (explicit failure, never an empty list), `inviteLinks()` with the companies
each produced and what they did, `auditLog()`, `tickets()`.
Routes: `/ops/*` — behind `is_operator`, path never linked from member surfaces, and a
test that fetches each as a member expects 404 (not 403, so the address stays unknown).
Tests: unreachable DB → explicit failure page; fault code on the member's error page
matches the `faults` row; member fetching `/ops` gets 404.
Built 2026-10-14: `core/audit.ts` (one writer of `admin_actions`), `recordFault` tells
operators once an hour per route+message, acts `admin.markFaultSeen`, `admin.clearFault`,
`admin.setMemberState` (transition table, reason required, owners and managers told, acting
sessions on the company dropped, `requires: "company"` refuses a suspended or removed
company with the reason), `admin.makeInviteLink`, `admin.revokeInviteLink`; support module
`support.openTicket` (anybody, rate-limited per email, reference `S-nnnnn`, receipt + mail
to SUPPORT_EMAIL, fault code attached only when it matches a row), `support.reply`,
`support.close`; pages `/ops`, `/ops/faults`, `/ops/checks`, `/ops/tickets`, `/ops/members`,
`/ops/members/[company]`, `/ops/invites`, `/ops/audit`, `/ops/settings`, `/ops/platform`;
`/help` carries the ticket form and the member's own tickets. The root `loading.tsx` was
removed because its Suspense boundary flushed a 200 before the operator layout could 404.
Reports and appeals land with the content they report (jobs, messages, feed) in week 2–3.
Restricted state is enforced on posting/accepting by the jobs module (week 2).
2026-12-11 (design/44 B11): `/ops/people` and `/ops/people/[person]` (`peoplePage`, `personForOps`), act `admin.setPersonState`; `/ops/disputes` goes to
`/ops/money#disputes`. `openSession` refuses a suspended person with the reason and `actorForToken` reads none for one.

## 26. `public` — §Signed out (7+5)

Routes: `/welcome` (what Pantara is, how a job travels), `/directory` (public companies),
`/market` (public jobs, read-only), `/record/[handle]` (if allowed), `/c/[token]`,
`/promises` (terms, data policy, with the version the viewer accepted), `/help`,
`/robots.txt`, `/sitemap.xml`, OG images per page type. Any gate: "what signing in would
give you" + `?to=` return (SPEC §Signed out · U5).
Tests: every public route renders with no session; every gated route redirects with `to`
and returns there after sign-in; sitemap lists only `in_directory` companies and public
jobs.
Built 2026-10-14: `modules/public/queries.ts` (`fieldCatalogue`, `directory` with q/field
filters hiding demo unless asked, `sitemapCompanies`), `modules/records/queries.ts`
(`recordFor(handle, viewer)`: null for an outsider unless listed and active, always for a
member or operator, carries `redirectedFrom`), pages `/directory`, `/market` (read-only
empty state until jobs), `/record/[handle]` (301 from an old handle), `/robots.txt`
(disallow everything outside production), `/sitemap.xml`. `core/files.ts` holds the file
visibility rule; routes no longer query the database (contract test).

## 27. `platform` — §The platform underneath (21)

Scripts: `migrate up|down|status`, `seed:system`, `seed:demo` (labels rows `demo=true`),
`backup` (nightly `pg_dump` to R2), `restore-drill` (restores last backup into a scratch
DB and times it; writes the result to `settings_kv`), `worker`, `trace` (regenerates
`design/TRACE.tsv` from `@spec` tags in tests).
CI: typecheck, lint, unit+act tests on Postgres, migration round-trip (empty and seeded),
journeys on a preview deploy; a red run blocks the Vercel production promotion.
Tests: every page renders on an empty DB and shows its empty state (a test iterates the
route list with an empty DB); every demo row's screen shows the demonstration label
(component `DemoMark` reads the `demo` column; test seeds one demo job and asserts the
label on `/market`).

## 28. `ui` — §What every screen owes (8)

Components: `EmptyState(what, next)`, `Loading`, `ErrorBoundary(faultCode)`, `DemoMark`,
`FigureSource(n, thin)`, `ActButton` (only rendered when `may()` allows; otherwise
`WhyNot`), responsive Shell (rail collapses to bottom bar <768px), keyboard focus order,
`aria-live` on act results.
Tests: axe on every route in journeys; keyboard-only journey for join→post→accept;
mobile viewport screenshots for the five rail places.
Week 3 close 2026-10-26: `ActForm`'s button is disabled until the page has hydrated, so a press before the page settles is never lost (Help's Appeal, F11).
2026-12-07 and 2026-12-08 (PR #55): `EmptyState(title, next)` draws the mark, the title and the next step; `what` is accepted and not drawn
(DEVIATIONS 2026-12-08). `Figure` writes "n/a" for a thin value, with "too few to say" under it. New shared pieces: `PageMotion` (the
motion inside a page), `motion` `whenSeen`/`useSeen`/`useCountTo` and `Reveal replay`, `charts/chart-motion.css`, `brand/BrandMark` (the
mark's moments in EmptyState, WhyNot, LastSaid, toasts, 404, error and DbDown), `Mark build` (the loader assembles it), new icons for the
price card; `PageTabs`' active count in `brand-ink`. Rules in design/11 "The rounds of 2026-12-07 and 2026-12-08".

---

## 29. `faucet` — testnet only (ADR-016)

`acts/claim.ts` (`faucet.claim`, signed out: one claim a day per wallet, three per network address, sent in `prepare`
before the transaction opens), `queries.ts` (what is left, read from the chain), `ui/FaucetForm.tsx`, page `/faucet`.
Closed unless `FAUCET_PRIVATE_KEY` and `ESCROW_TOKEN` are set; `env()` refuses the key on Arbitrum One. Tests:
`__tests__/faucet.test.ts`.

## 30. `agent` — the Studio as a conversation (design/29)

`tiers.ts` (every act's tier: read, draft, commit, money, never with its reason), `catalogue.ts` (the tools: the assistant's reads,
`studio_plan`, and acts with their one-line says and the card a proposal draws; schemas from each act's zod input; `callTool` runs a read
or a draft, draws a proposal for commit and money, refuses anything else or anything without the member's quoted intent), `loop.ts`
(`runTurn`: the engine's `converse`, or with no model the floor: the rules' question shapes, a draft, a cut offered for work described;
a trade picked is cut as written; next-step chips from what the turn did), `acts/say.ts` (`agent.say`, the member's turn), `queries.ts`
(`studioThreads`, `conversation` with parts and proposal states), `suggest.ts` (the typeahead: verbs, `@` listed companies, `J-` own jobs,
`#` fields and trades, own earlier asks), `ui/StudioChat.tsx`, `ui/ProposalCard.tsx`, `ui/PlanCanvas.tsx`. Core: `core/agent/proposals.ts`
(propose, `confirmProposal` runs the act as drawn with the proposal id as its op id, `declineProposal`), `core/agent/turns.ts` (parts,
`keepAnswer`, `keepConfirmed` linking a plan made), `core/engine/converse.ts` (streamed Messages API with tools, prompt-cached),
`core/same-origin.ts`. Routes: `POST /api/studio/turn` (SSE), `GET /api/studio/suggest`; actions `confirmProposalAction`,
`declineProposalAction`. Tests: `tests/unit/agent-tiers.test.ts`, `__tests__/proposals.test.ts` (tamper, expiry, other person or
company, decline, not-a-tool, 8 presses at once run once, 40 conversations at once), `__tests__/loop.test.ts` (a record's words cannot
draw a write, a card is a streamed part, drafts run, the floor's cut lands on the canvas, typeahead visibility, the stream parser, the
origin check), journey week-2 "the Studio is a conversation".
Screens 2026-12-08 (PR #55, Kirill's notes): a card that did not run (a `cannot-cut-retry`, or a press that never came back) shows one
short line and a real Try again (`ui/Failed` `failLine`, `FailLine`, `TryAgain`); a card waiting more than 5.5 minutes offers it too, since
`CardState` carries no run start time; the cut map no longer sticks on "Breaking it into jobs". A dropped stream says "Connection lost"
once, under the newest turn (`TurnEnd`); a turn holding a card adds nothing under it. The server's sentences in `studio/acts/plan.ts`
`cutFailed` are still two sentences; the line shows a short form and keeps the whole in its title. A real refusal (`cannot-cut`) is drawn
in full. Highlights in answers take colour by meaning (`ui/highlight.ts` `toneOf`, `answer.css`). Tests:
`__tests__/studio-errors.test.tsx`.


### Week 3 close review fixes (2026-10-27)

Every capped write locks the company row before it counts (`core/plans` `underCap` takes a count function and locks, `lockForCaps`);
`intoProject` counts a project wherever an open job reaches it (attach, post into, re-post a step, Studio rows into a plan's project);
`jobs.saveSearch` reads its matches in its own transaction (a second connection under the lock starved the pool). `records.rulesRecount`
re-scores companies counted under older rules, hourly and once at every release. Private jobs' failure and paying rows show their month.
The market's score filters read only scores the viewer may see. Held messages release only while still held. Joining the Race is owner-only
(`company.record`). Demo companies carry the demo mark on every Race board; demo rooms are not suggested to real companies. Re-saving the
same door emits nothing. A report decided the same way again keeps its date. The Wire's topics, fields and most-named jobs count only
readable posts, and Trending only readable replies. A fully private view drops who opened it after the hour; a failed view count is a fault.
Migration 0060 folds a company's second shortlist into its first before the per-member copy. Tests: `premium/__tests__/caps-race.test.ts`,
`records/__tests__/w3-close-fixes.test.ts`, `score-rules4.test.ts` (one conversation once, demo reporters, rooms, the recount),
`directory.test.ts` (duplicate lists), `jobs/work.test.ts` (the licence rule).

## 31. `crm` — Contacts, the umbrella CRM (design/42; Kirill 2026-12-03)

- **Acts**: `crm.add`, `crm.edit`, `crm.remove`, `crm.addHandle`, `crm.removeHandle`, `crm.mark`, `crm.privacy`, `crm.link`, `crm.merge`, `crm.log`,
  `crm.reply`, `crm.import`, `crm.watch`, `crm.unwatch`, `crm.addTopic`, `crm.removeTopic`, `crm.askChannel`. Every one calls `may(actor, "crm.keep")`;
  one on a contact also `crm.contact` (its company, and its owner when private).
- **Queries**: `contactsPage`, `contactOf`, `whoKnows`, `lookalikes`, `companyNews`, `watchesOf`, `channelsOf`, `companiesNamed`; `today`,
  `engageNext`, `fitsWith`. Visibility in SQL (`seen`).
- **Events**: emits `contact.*`, `contacts.imported`, `watch.started`, `watch.stopped`, `topic.*`, `channel.asked`; listens to `message.sent`.
- **Jobs**: `crm.watch` (daily), `crm.watchOne`.
- **Reply on Pantara** is the inbox's own `messages.open`, called from `app/_actions/crm` (the app composes; the module does not import messages).

## Cross-cutting rules every module obeys

1. Reads in `queries.ts`, writes in `acts/`, nothing else touches the DB.
2. Every act: zod → viewer → `may` → tx → write → `emit` → return `{ok, says, href}`.
3. Visibility in SQL, from the resolver's rules, never in a component.
4. Every event that should notify goes through `notify()`.
5. Every figure shown carries `{value, n, thin}` and renders through `FigureSource`.
6. Every control is rendered only when `may()` says yes; otherwise the reason is printed.
7. Every test file tags the spec lines it proves: `// @spec §Vouches · U2`.

## Audit pass additions, 2026-10-14

Built the same day the five SPEC/SCOPE audits reported, each with a test; see
`walkthroughs/week-4.md` and `DEVIATIONS.md` for what stays open.

- `core`: `visibility.redactForViewer` (batched resolver for lists), `notify.notifyCompany`,
  `public-routes.safePath`, `when.ts` (dates in the member's format), terms re-acceptance in
  the act pipeline, unverified refusals naming the act, `company.act` = manager or owner.
- `jobs`: `jobs.look` + `lookingNow` (migration 0011), `jobs.post` with `inviteCompanyId`
  (members-only + direct invitation), room members ask and save on room-only jobs,
  `jobs/events.ts` (an accepted wire offer becomes an invitation), typical price beside jobs,
  work-list rows fold the rarer moves under "More moves".
- `messages`: `messages.report`, `left_at` on room membership (migration 0009), held
  messages released on a shared job, inbox order by last delivered message or opening.
- `societies`: the room picker on the job form; leaving ends room access.
- `moderation`/`admin`: `reports.subject_company_id` (migration 0008); an upheld decision
  reaches the company it concerns, listed on `/help` with the report id to appeal.
- `notifications`: `in_product` (migration 0010); preferences govern the list and the mailer.
- `premium`: `activateNow`, `premium/events.ts` (Stripe plan payment), `premium.expire`.
- `money`: `usdcRail` (direct transfer, operator-confirmed), plan checkout routed by the
  webhook, invoice PDF at `/money/invoices/[number]/pdf`.
- `network`: lines from accepted jobs with `settled`, per-currency totals, available-now list.
- `records`: lists obey the resolver, `generateMetadata` + `opengraph-image`, vouches given
  with withdraw, score history naming its cause.
- `assistant`: `draft_job`, `compare` over fields, `compare_periods`.
- `accounts`: `/invite/[token]`, `?to=` carried through join and verify, export covers more
  tables, data-policy acceptance at join; `seed:local` and the demo "life" phase.


### feed · following a company (client call 2026-11-26, 36:45; built 2026-11-28)
A company is followed as a Wire topic, `company:<id>` in `topic_follows`, through the same `feed.follow` and `feed.unfollow` acts. Only a
listed, active company other than your own can be followed. The followed company's owners and managers are told once
(`company.followed`). Its posts show in the Wire's Following lens (`followedBy`). Its record page shows Follow, or Following with its tick,
and the follower count (`records/record-queries.followOf`, `records/ui/record/FollowButton`).

PR #51 2026-12-04: `followOf` also returns `following` (the `company:%` topics it follows) and `posts` (its live thread-starting posts);
the record head shows posts, followers and following, and its Posts tab reads `feed/queries.postsBy(companyId, viewer)` through `base`
and `readable`. A Wire name's card (`feed/ui/wire/AuthorPeek`, posts and replies alike; `ReplyPeek` carries `company_id`, the score
through `redactForViewer`, and `delivered`) asks `GET /api/peek?c=<uuid>` once it opens: the follower count and the companies both
worked with (`network/queries.mutualsWith`, listed ones named, two at most). It answers only for a company `feed/queries.onWireFor` says the
reader could see on the Wire (404 for a suspended, restricted or closed one, or an unknown id; 400 for a non-id), so a raw id reads nothing
the Wire would not have shown (`feed/__tests__/peek-route.test.ts`).

### feed · For you, ranked as X ranks (client call 2026-11-26, 34:39; built 2026-11-28)
A member's Wire opens a first tab, **For you** (`/wire?lens=foryou`; a stranger reads Everything). It is modelled on X's open-sourced
home-timeline recommender (`feed/for-you.ts`):
1. **Candidates:** the last 14 days' posts, up to 300, that the reader may read, from what it follows and from everyone else.
2. **Score:** engagement × network × trust × freshness.
   - Engagement is a weighted sum with X's heavy-ranker weights: a like 0.5, a quote 1, a reply 13.5, the author answering someone in its
     own thread 75, an open report -369. The sum is floored, so a reported post sinks.
   - Network: a followed company ×2, a followed field or topic ×1.5, a company with settled work between them ×1.3.
   - Trust: 1 + score/200, so from 1 to 1.5.
   - Freshness: halves every 18 hours.
3. **Author diversity:** picked best-first, each further post of the same company worth 0.6 of the one before.

Nothing is learned or stored. Every figure is read when the page is drawn. Tested in `for-you.test.ts` and `feed.test.ts`.

### feed · breaking news (client call 2026-11-26, 35:08; built 2026-11-28)
The Wire's News card shows live world headlines in place of its samples:
- **Source:** public RSS feeds (BBC News world, Al Jazeera, The Guardian world), read every ten minutes by `feed.news` (schedule
  `wire.news`).
- **Storage:** kept as one `settings_kv` row (`wire/news`). The page reads that row and never fetches anything itself.
- **What is kept:** a headline, its publisher, its time and a link out (`rel=noopener noreferrer nofollow`). The story's text never is.
- **Selection:** a day's headlines, newest first, a title once, never three in a row from one publisher. Breaking means under an hour
  old, or "live" or "breaking" in the title.
- **Failure:** a round where no feed can be read keeps the last headlines. The samples, marked so, show only until the first read.

### verification · Stripe Identity (client call 2026-11-26, 08:30; Pantara-Money-Services.pdf "Stripe Identity"; built 2026-11-28)
`IDENTITY_ADAPTER=stripe` sends the **person** check to Stripe Identity.
- **Start:** a verification session with a document and a live, matching selfie. The member is sent to Stripe's page and comes back to
  Settings.
- **Result:** it comes by Stripe webhook. `money/jobs` receives `identity.verification_session.*` and emits `identity.provider_result`;
  `verification/events.ts` records it once, on the started check with that session. verified → passed; requires_input or canceled →
  failed, with a plain reason. The member is told in the same words as an operator's decision. `checked_by` is "stripe".
- **Stays manual:** company, investor, raiser and closed-raise checks need documents Stripe does not read, so they stay with the reviewer.
- **Switching on:** it needs `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, and env.ts refuses to start without them. Until they are
  set, prod stays on `manual`.
