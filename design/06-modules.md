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
`accounts.addSocialLink`, `accounts.removeSocialLink`, `accounts.requestExport` (job),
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

## 4. `verification` — SCOPE p4 "Identity checks before work, and an investor check for capital bricks"; §Account · 11

Acts: `verification.start(kind)` → port `IdentityCheck`; `verification.recordResult`
(webhook or operator; writes `checked_by`, `checked_at`), `verification.operatorConfirm`.
Queries: `checksFor(company)`, `isVerifiedFor(action)`.
Gate: `may("job.accept")` requires a passed person check; `may("job.accept")` on a job in
field `CP` (Capital) additionally requires `investor` passed (SCOPE). Both are rules in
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
by the DB; vanity change leaves a redirect; view count stores nothing identifying;
preview-as renders without changing the session.
Week 3 fix 2026-10-25: `/record/[handle]` draws the switchable sections in the stored order through `drawnSections`, and the Documents and vouches tab and its count follow only what is drawn, the confirmed vouches the company gave included (QA W3-4); `member.joined`, `member.removed` and `member.left` recompute the score, and closing an account writes `member.left` for each company the person leaves, whose recount runs after the erasure commits (an after-commit listener; a failure is a fault, never a held erasure) (QA W3-5); `pinJob` locks the company row first (`for no key update`) and places a new pin after the last position, so pins at once keep the five-pin ceiling (QA W3-10a); `revokeCredential` refuses an unknown or already-revoked credential and emits nothing (QA W3-10b).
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
Week 3 fix 2026-10-25: an ignored offer reads as waiting in the offerer's sent requests (`requestsSentBy`) and a withdraw expires its declined request; migration 0056 expires those left declined before the fix (QA W3-2); the withdraw confirm says who may offer again and when (QA W3-10c).
Built 2026-10-14 (`vouches.test.ts`): the four acts (offer writes one `requests` row for
the recipient and nothing visible anywhere; ignore tells nobody; withdraw removes from
both records), listener superseding on `job.confirmed`, queries, "Offer a vouch" on
another company's record, `/inbox/requests` (the one inbox of requests, owned by messages).
Ceiling 5 a month (DEVIATIONS). The network's dotted line lands with the network module.

## 7. `jobs` — §Posting work (11+7), §A job (9+6), §The work list (8+4), §The market (10+5)

Acts: `jobs.saveDraft`, `jobs.post` (THE one posting act: used by the form, the Studio,
the assistant and "turn conversation into a job"; writes job + criteria + hold request if
payment terms say so), `jobs.edit` (only `open` and unheld; writes `job.edited` with diff),
`jobs.withdraw(reason)`, `jobs.repost`, `jobs.saveTemplate`, `jobs.postFromTemplate`,
`jobs.invite(company)`, `jobs.respondToInvitation`, `jobs.ask`, `jobs.answer`,
`jobs.accept` (FOR UPDATE; refuses with reason: held, not visible, own job, role,
unverified, licence required, capital check), `jobs.counterOffer`, `jobs.decideCounterOffer`,
`jobs.handBack(reason)` (before `delivered`; not a failure for the score if before any
delivery), `jobs.proposeHandOn`, `jobs.decideHandOn`, `jobs.deliver`, `jobs.confirm` (each
side; flips to `confirmed` when both), `jobs.dispute(reason)`, `jobs.saveJob`,
`jobs.unsaveJob`, `jobs.saveSearch`, `jobs.deleteSearch`, `jobs.exportWorkList` (job → CSV).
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

## 10. `directory` — §Finding a company (10+4)

Acts: `directory.shortlist`, `directory.unshortlist`, `directory.compare` (read),
`directory.inviteFromShortlist` → `jobs.invite`.
Queries: `companies(params, viewer)` honouring `in_directory` and visibility; filters
(field, location, size, score, availability, delivered recently); sort (delivery count,
score, recency); `deliveredBy(company)`; `mutuals(viewer, company)`; `suggestSuppliers(job)`
from confirmed work in that field, returns [] when none.
Tests: ordering never reads plan/subscription; suppliers empty rather than padded.
Week 3 fix 2026-10-25: a card's mutual count reads the viewer's `LINE` and the result's `OPEN_LINE`, the pair page's `mutualsWith` rule, so a direct or room-only job is never counted (QA W3-1).
Built 2026-10-14 (`directory.test.ts`): `companies()` (one query: words, field, location,
size, score floor, available now, delivered within N days; sorts by deliveries, score,
recency, name; per result delivered count, last delivered, availability, companies in
common), `shortlistOf` (compare from the record: score components, deliveries, volume),
`suppliersFor(job)` (confirmed work in the field, same type first, nobody when none),
acts shortlist/unshortlist; `/directory` rewritten, `/directory/shortlist` with invite to
an open job through `jobs.invite`, supplier suggestions on the poster's open job page.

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

## 12. `messages` — §Messages (11+7)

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

## 13. `feed` — §The feed (8+5)

Acts: `feed.post` (rate-limited), `feed.reply`, `feed.like`, `feed.unlike`, `feed.quote`,
`feed.offer(post)` → `requests(kind='offer')` to the poster, `feed.edit`, `feed.delete`
(soft; replies stay coherent), `feed.follow(topic)`, `feed.unfollow`, `feed.report`.
Queries: `feed(lens: all|following|topic, viewer)`, `post(id)`.
Tests: rate limit; deleted post leaves replies readable with a tombstone; offer arrives
as a request.
Week 3 fix 2026-10-25: `feed.delete`, an upheld post report and an upheld appeal remove or restore a post only through `core/posts.setPostRemoved`, so a root's `reply_count` is its live replies; `feed.delete` emits and says Deleted only when it changed the post, so a second delete at once is refused `not-found`; migration 0056 recounts every root whose stored count differs from its live replies (QA W3-9).

## 14. `network` — §The network (9+6)

Acts: `network.askIntroduction(via, to)` → request to `via`; `network.setAvailability`;
`network.export` (CSV).
Queries: `mapFor(company, filters)` from the materialised edges, no cache of a first
result; `reach(company, depth≤3)`; `shortestPath(a, b)`; `gaps(company)` (fields with no
edge); `availableNow(field)`.
Tests: edges from accepted jobs (settled counted separately); vouch edge flagged dotted; path bounded.
Week 3 fix 2026-10-25: `askIntroduction` checks the middle party's line to the target over `OPEN_LINE`, the map's rule, so a private link is refused as no link (`no-path`) (QA W3-3); the availability form and its sentence name where it shows: the directory, Available now, supplier lists, if the company is listed (QA W3-10d).
Built 2026-10-14 (`network.test.ts`): `edgesFor` (solid from accepted jobs with
filters; dotted from confirmed vouches), `reach` (recursive CTE over the same accepted-job lines, ≤3 hops, 500 rows),
`shortestPath` (≤6 hops, real jobs only), `gaps`, `availableNow`; acts `askIntroduction`
(middle party must be a counterparty of both; a request in their inbox; accepted → a
three-party room via messages) and `setAvailability`; `/network` (lines, reach, path
finder, gaps, availability) and `/network/export` CSV. A drawn map is week 4 polish; the
materialised edges view is unnecessary at this scale (one CTE per page).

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
verification, untested against Stripe until keys exist), `acts/ledger.ts` (`book()` refuses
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
Not yet: PDF rendering job (the invoice page prints), Stripe Connect onboarding link.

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

## 19. `race` — SCOPE §08.1 (prototype behaviour)

Opt-in per company (`race_opt_in` on companies; default off = "optional for users").
Queries: four boards from real rows: height (confirmed jobs), breadth (distinct fields
delivered), flow (paid volume per currency), chain (projects completed as holder). Earned
faces at 75/125/200 confirmed jobs. No acts except `race.optIn/optOut`.
Tests: a company with no confirmed work has no rank; only counterparty confirmations move it.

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
2026-10-23 (pantara1 parity, reads only): `/premium` adds the line "Money buys capacity. It cannot buy a better place in
anything anybody sees", bars for each cap you are against with the next plan's cap on the same axis (`ui/Ceiling`), "What
each plan allows" as one log axis per cap with every plan's dot and your own tick (`ui/Ladder`, `#ladder`), the credit pool by
kind (`#credits`, `creditUse`), and the eight moves money never buys; a fee that is the same on every plan is said once under
the cards instead of on each.

## 21. `seo` — SCOPE §08.1 "Business analysis for corporate profiles … proposes solutions as bricks or blocks"

Acts: `seo.scan(markets)` → job → engine port `analyseVisibility` (web fetch of the
company's public footprint + search presence; stored as findings), `seo.postProposed`
→ `studio.post`. Costs credits. Template and automation level refined with the client
(SCOPE §08.1).
Tests: scan produces findings rows or a plain failure; proposed jobs go through the one
posting act.
Built 2026-10-14 (`seo.test.ts`): `analyse.ts` (allowlisted bounded fetch: public hosts
only, 10 s, 1 MB; facts extracted from the HTML; a ten-point checklist; proposals only
for what failed, grouped by the field that fixes them), act `seo.scan` (included on paid
plans, else 12 credits through the engine wrapper; one scan at a time) → job `seo.scan`
(findings + score + proposals stored; a failed fetch is stored plainly), act
`seo.postProposed` (→ `writeJob` with `job.posted`, a project when more than one, under
the open-jobs cap), `/seo`. Markets are stored for the search-presence step, which lands
with the client's choice of engines (SCOPE §08.1 "refined with the client").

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

---

## 29. `faucet` — testnet only (ADR-016)

`acts/claim.ts` (`faucet.claim`, signed out: one claim a day per wallet, three per network address, sent in `prepare`
before the transaction opens), `queries.ts` (what is left, read from the chain), `ui/FaucetForm.tsx`, page `/faucet`.
Closed unless `FAUCET_PRIVATE_KEY` and `ESCROW_TOKEN` are set; `env()` refuses the key on Arbitrum One. Tests:
`__tests__/faucet.test.ts`.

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

