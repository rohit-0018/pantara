# Walkthrough · Week 4 — Intelligence, operations and finish

Run on the latest build. `npm run journeys` scripts steps 1, 3–9 (`tests/journeys/week-4.spec.ts`,
7 journeys) and the every-screen pass (`screens.spec.ts`). Each step names the SPEC lines it shows.

## Script
1. **Assistant** (§The assistant · 1–6, U1–U3): `/assistant`, ask "which open jobs in security pay the most"; the answer names its sources (jobs, records) and the credits it cost; a question the record cannot answer is refused in words, not with an invented figure. The assistant reads through the same queries the pages use, so it never shows a row the viewer cannot see.
2. **Studio from a brief** (§The Studio · 3–10): paste a brief, "Cut it into jobs"; the plan lists jobs with fields and prices; post one from the plan: it is the same `jobs.post` act, under the same caps.
3. **Plans and caps** (§Premium, SCOPE §09): `/premium` shows the three plans and what the company has used of its caps; as a Standard company, post an eleventh open job → refused naming the cap and the plan that lifts it; subscribe to Operator on `/premium`; the operator confirms the plan change on `/ops/money` → the eleventh posts; cancel returns the company to Standard.
4. **Prices** (§Prices and market data · 1–6, U1–U4): `/prices` shows typical price per field and job type with `n` and "too few to say" under the threshold; save a view; set an alert (it fires once per crossing); export CSV; snapshots record movement after `npm run worker`.
5. **Search** (§Search · 1–5): `/search?q=bridge` groups jobs, companies, rooms and posts; the visibility parity test proves it shows nothing a module query would hide.
6. **SEO** (§Search presence): `/seo` runs a scan of the company's public record; findings become proposed jobs through the one post act. Search-engine presence waits on the client's list of engines (DEVIATIONS).
7. **Notifications** (§Notifications · 1–6, U1–U5): every category has an "email each / hourly digest / off" setting on `/settings`; security cannot be turned off; the digest job sends one mail per hour; every notification's link resolves (contract test).
8. **Moderation** (§Societies · 10, §The feed · 5, §Administration): report a post → `/ops/reports` queue with states and owners; decide → the reporter follows it; the author appeals and an appeal can reverse a removal; every decision has an audit row.
9. **Every screen** (§What every screen owes · 1–8): every route passes axe (WCAG 2.0 A/AA, serious and critical) signed out and in; no sideways scroll at 390 px; the market's first control is reachable by Tab; loading states on every list; error pages print a fault code and a way to `/help`.
10. **Performance** (design/12 week 4 day 4): `npm run perf http://localhost:3100 <session cookie>` against `next start` with the demo dataset: p95 time-to-first-byte under 600 ms on the five rail places.
11. **Traceability** (design/01): `npm run trace` regenerates `design/TRACE.tsv` from the `@spec` tags and names any SPEC section no test covers.

## Status 2026-10-14
Steps 1–9 are built and unit-tested (`assistant`, `premium`, `seo`, `prices`, `search`,
`notifications`, `moderation`/`appeals` tests) and, except step 2, driven end to end by
`week-4.spec.ts` on a production build (the SEO step proves the SSRF guard: a scan of a
private address is refused and stored plainly). Step 9 is `screens.spec.ts`, 28 page loads.
Writing the moderation journey found that the author of a removed post was never told and
had nothing to appeal; migration 0008 gives a report its subject company, an upheld
decision notifies it, and `/help` lists it as "Decision against you" with the report id. Step 10 measured on the production build with the demo
dataset: `/` 16 ms, `/market` 15 ms, `/work` 29 ms, `/inbox` 26 ms, `/wire` 27 ms at p95
(25 requests each, local Postgres). Step 11: 124 tags across 32 test files; the trace names
no uncovered section.

Found and fixed while writing the demo dataset through the real acts: confirmed licences
never reached the accept gate (`core/trust.ts` returned none since week 1, so nobody could
accept a security, legal or compliance job), and the worker rendered per-event
notification mail with no template registered (every such mail failed). Both now have
tests (`work.test.ts`, `contract.test.ts`).

Audit pass, 2026-10-14 (later): five read-only audits went through every SPEC bullet and the
SCOPE document, each citing file and test. What they found was built the same day, each with
a test: room-only jobs postable from the form, requests answerable, room access ending on
leave, lists obeying the record's visibility resolver, viewers read-only, an open redirect on
/enter, the health route's error text, terms re-acceptance enforced, notification preferences
honoured, Stripe plan activation and expiry, the USDC rail, network lines from accepted
jobs, typical price beside jobs, who else is looking, conversation reports, Studio partial
posting, invite links resolving, the invoice PDF, link previews, vouches given, the
assistant drafting a job, decisions against a company reaching it, dates in the member's
format on every screen, posting to one company, held messages released on a shared job,
the terms banner, saved views answered on open, score causes named. 128 tests, 26 journeys.
What stays open is in DEVIATIONS with who decides it.

Verification pass, same evening: two further read-only agents re-checked every fix above
against code and tests. They confirmed the fixes exist and found three defects in them
(readmission to a room stayed locked out, editing a room-only job would have made it
public, the USDC instruction divided by the wrong unit), one test that was never collected
(the invoice PDF), posted markers lost on saving a Studio plan, and a dozen date calls
still on the defaults. All fixed and tested the same evening: 131 tests, 28 journeys.
A third round found Studio rows losing dependencies when joining a project, the directory
ordering on a hidden score, search re-matching by substring, room-safe job edits and two
dates; fixed, 133 tests. Its leftovers were taken the same night: reach, the shortest path
and the gaps now walk the same accepted-job lines the map draws; `/verify` keeps where you
were going through the sign-in page; operator pages read dates in the operator's own
settings (and `viewer()` is one lookup per request); `tests/unit` collects `.tsx` too.
A second adversarial SCOPE audit followed (one agent, every deliverable against code and
test). Its five MUST findings were confirmed and fixed with tests: the payer's balance went
negative after every settlement (ledger now books funding and refunds against the rail's
external account; chargebacks debit the payee); events written outside an act (`job.paid`
on release, expiries, holds) never reached their listeners, so the paying component,
project progress and price snapshots were dead on release (`emitEvent`); "Save as draft"
was a separate empty form (now a button inside the job form; week-2 journey); the contact
rule was skipped once the recipient archived the thread; a hidden score showed on the Wire
and in society rooms; USDC receipts never reached the operator's queue. The audit's SHOULD
and NICE items are listed in DEVIATIONS as open work with who decides.
A verifier over those fixes then found: Enter in a field saved a draft (the draft button
came first in the DOM; ActForm now renders anything secondary after the primary button), the
public market printed an unredacted poster score, a chargeback booked on an unreleased hold
and for the gross amount, a dashboard refund was silently dropped, and the terms banner
disagreed with the act gate. All fixed and tested (134 tests, 28 journeys). Phone navigation,
the SEO/Help/Terms doors, the accept form on /promises, credits with the month's grant, the
social-links form, ticket answers on /help, Decline on invitations and the Disputed market
row were built in the same round.
Then, from the audit's SHOULD list: the Figure 6 road on the job page with a link to its
room, Figure 8 inbox counters and lenses, Figure 9 market lenses with Save this search and
narrowing by society, the Figure 5 90% band, link previews on detail pages, Studio posts
carrying hold and visibility, directory pills from worked fields, the operator's plan form
(price, credits, caps, fee) and a `release` script so a host always has its schedules.
A verifier over those found a fee invoice readable by a viewer with no company, a declined
invitation telling nobody, a pair title ignoring `?of=`, inbox counts capped by the page,
Save this search saving nothing when only a lens was on, and "wants" bypassing the fields
audience; all fixed. Then: the operator's queue of money held a week past delivery with one
tick missing, the operator pages in the axe and phone sweep, a job cut from a message naming
its thread. 135 tests, 28 journeys plus the operator sweep.
Its verifier's leftovers followed: the thread link only for somebody who can open the
thread, a delivered job whose hold was never funded in the operator's queue, archived rooms
out of the inbox count, the platform page's "nothing recorded yet" warnings in ink so the
operator sweep covers it, a failed SEO scan refunding its credits, engine calls naming rules
or templates when no model answered, and reconcile asking the rail again for a hold released
over an hour ago without a reference. 136 tests, 29 journeys.
A verifier over that round led to Stripe idempotency keys on transfers and refunds, a failed
scan being final, reconcile bounded to a day, the brand colour off every ground it failed
contrast on, and a last-24-hours readout on the platform page (events, faults and their
rate, mail, jobs). Axe over every page with demo data is clean; the perf budget holds.
`npm run seed:features` (2026-10-14) then fills the local database so every feature can be
tested one by one as Dev Co and as the operator; the README table says where each shows.
An agent then drove all four weekly scripts against the local build as the client would
(79 steps; scripts under /tmp, accounts walk-*@example.test). It found and we fixed the same
evening: the second-factor step never left its page after a valid code, SEO proposals landed
in a closed field, search had no Wire group, the directory's field filter ignored delivered
work, an owner could not even try to step down, a nameless confirmer read "a verified
member", an appeal needed a hand-typed report id, the unverified refusal read oddly, and the
assistant refused the walkthrough's own question about the best-paid open jobs. The rest
passed; what it could not drive (alert firing, digests, perf on :3100) is schedule- or
host-bound. `design/walkthroughs/local-test-script.md` is the tester's version.
A second agent then clicked every control on every page as owner, manager, viewer and
operator with the seeded data (220 pages each). Fixed the same night, in three batches: Home
now reads the work list and the record; a viewer sees the reason instead of a write control
everywhere (`ActForm` gate + `WhyNot`) and is a party to its company's jobs; society
invitations reach the requests page; invite, hand-on and project forms take a handle; a split
or refund is said on the job page with the operator's reason; raw enums, raw JSON, a raw ISO
date and raw event names read as words; a form left its paragraph on the plan page; loading
skeletons stay only on routes without a 404 child so a missing row is a real 404; restricted
companies' records stay readable to members. Left as they are: operator acts whose row
leaves the list show no sentence (the audit log proves them), and background work needs
`npm run worker` locally.
A verifier over those batches then listed thirteen more places a viewer still met a
control that refused (Wire cards, the vouch offer, pins and withdrawals, saved searches, the
inbox, the assistant, prices, the shortlist, a new society, the pair page, the Race, SEO,
funding); all now give way to the reason, a browser check as dev-viewer counts the reasons on
each. A handle nobody answers to is refused in words; a society invite checks its target.
Round two of the click-everything tester (all four roles, the test script step by step)
found nineteen more; fixed: posting a proposed SEO job faulted on the seed's spelling of
its field, a network line printed one total under two currencies, a waiting application
still offered Apply, raw report states, a job code twice on inbox rows, the terms page silent
for a member who never accepted, the email twice on the people row, raw search states,
twelve copies of the viewer's reason on the record room, and the wrong sentence for who
may move money or change the plan. Left: the USDC address and memo once a hold is held,
and cosmetic chip spacing.

2026-10-15, morning (Rohit asked "is the assistant good enough?" and for help on every
screen): every page now has an "Ask about this page" door that opens the assistant with a card
about that screen (`assistant/guide.ts`, one entry per route; a test walks `src/app` so a page
without one fails), and questions about a screen are free. Measured against SPEC §The assistant
the gaps were: no decomposition from the assistant itself, narrow phrasings without an API key,
and no sense of the page or job you were on. Built: `cut_objective` through the Studio's own
act (its four credits, nothing more), `waiting_on_me`, `job_status` (by code or from the job
page), `guideByTask` for "how do I …", synonyms, and the thread remembers its screen
(migration 0012). The copy backlog closed the same morning: state words as nouns everywhere
(`src/ui/labels.ts`), the edit page's two cases, report references `RP-XXXXXX`, the money
sentence that was untrue on bank transfer, and four reassurance strings. `LastSaid` keeps an
act's sentence at the top of the page when its row leaves, proven on the operator's release.
A fresh tester agent drove all of it as four roles and found nine more: the guide's state
words did not match the screens, the money answer named nobody, invoice, notification and
rail words were raw, the Studio's refusal carried its field name, reports had a different
reference on each side, plurals, and the Ask button did not say what a question would cost.
All fixed the same morning; axe clean on every page swept; the local database was rebuilt
from the seeds afterwards so Rohit's test data is untouched.

Third adversarial SPEC audit, 2026-10-15 (the sections the first two left thin): six MUSTs,
all built the same day with tests. Deadlines typed into a form were parsed in the server's
zone, not the member's (`wallToInstant` in `core/when.ts`, `deadlineIn` in the job form; the
edit page shows the deadline in the member's zone). A hand-on could give a job to a company
with no passed identity check, and a counter-offer was accepted without judging the offerer
again (`jobs/hold-gate.ts`, used by both). One party could open the shared pair page to the
public on its own (migration 0013: each side opens its own door, the page opens as far as
both allow). A counter-offer skipped the society room check. A direct offer on a room-only
job pointed the invitee at a job it could not open. Accept was drawn for members the act
would refuse (`acceptGateFor` on the job page). The audit's sixteen SHOULD items are in `design/16-audit-3.md`; fifteen were done the same
day (migration 0014 `messages.delivered_at`, truthful removals, loading states, the scan judging
every redirect hop, and the rest), one is met as specified.

Not done, and why: the staging and production proofs (Vercel + Neon, Stripe test keys,
Resend domain, the production restore drill, CI on the first push) need access Rohit has
not yet granted; the reconciliation of DEVIATIONS with the client is a meeting, not code.
