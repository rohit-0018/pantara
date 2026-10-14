# Deviations and adjustments log

SCOPE §08.4: "A simple running list of these adjustments is kept so both sides have
visibility." Every row is something that differs from the SPEC's or the prototype's letter,
or a default taken where the client has not yet answered. Rows are never deleted; a
resolved row gets its resolution.

| Date | Raised by | Item | Why | Status |
|------|-----------|------|-----|--------|
| 2026-10-13 | us | Pantara Life, the Workroom (calls, Scribe), the Clerk, Flows, the Consensus (except price references) are not built in the month | SCOPE §08.3 lists Flows, Consensus, Clerk, AI legal assistant as later stage; Life and Workroom are not in SCOPE's six areas at all | Open: confirm with client that Life and Workroom follow the same rule |
| 2026-10-13 | us | Money is in scope despite SPEC's final line excluding it | SCOPE p4 "Payments and trust, as shared since the specification" | Accepted by SCOPE |
| 2026-10-13 | us | Pantara never holds funds; held funds live with a regulated rail (Stripe Connect) and a stablecoin provider; a self-custody escrow contract is after the month | Regulatory (08, ADR-004) | Open: client to confirm rail, fee, currencies |
| 2026-10-13 | us | File "scanning" in the month means type sniffing, size ceilings, image re-encoding and attachment-only serving; a malware scanner adapter is wired after the month | No scanner runs on Vercel functions (13 B6) | Open: tell the client |
| 2026-10-13 | us | VAT on the fee invoice: fields exist, rate applied only to the fee line | Accounting input pending | Open |
| 2026-10-13 | us | Identity checks are operator-confirmed (manual adapter) until a provider is chosen | SCOPE §09 input pending | Open |
| 2026-10-13 | us | Fields seeded with the prototype's 12 crypto-protocol fields | SCOPE §09 "launch focus across industries" pending | Open |
| 2026-10-13 | us | The Race is opt-in, default off, and shows only opted-in companies | SCOPE §08.1 "optional for users" | Proposed |
| 2026-10-13 | us | Premium feature gates are caps and credits, never feed position | Prototype rule "a tier buys places, never position"; the founder's earlier request for a House feed lift (`legacy/FOUNDER-FEEDBACK-2026-09-18.md` FB8) was answered "have a think"; SPEC §Finding · U2 "never purchasable" | Open: confirm with client |
| 2026-10-13 | us | Motion+ paid animation library replaced by an open shim | Licence not in the handover (ADR-003) | Decided 2026-10-14: keep the shim |
| 2026-10-13 | us | The prototype's "member" (a company) and "person" are now two entities with roles | SPEC §People inside a company | Accepted by SPEC |
| 2026-10-14 | us | Platform fee is deducted from the payee's proceeds and invoiced by Pantara to the payee (`INV-F-…`); the payer's work invoice shows the full price | design/08 said "invoiced to the payer" while also defining payee = price − fee; the ledger can only do one. Client input §F 2 decides | Open: client to confirm who bears the fee |
| 2026-10-14 | us | Invoice PDF rendering deferred; `/money/invoices/[number]` is a printable page | Playwright-in-worker PDF job is a day's work; the numbers and the record are what the spec needs first | Resolved 2026-10-14: `/money/invoices/[number]/pdf` renders the file (@react-pdf) |
| 2026-10-14 | us | For `hold: none` jobs the state machine ends at `confirmed` ("Both ticked"); `paid` is only written when a rail confirms a release | A job that never used held funds has nothing to settle through Pantara | — |
| 2026-10-14 | us | Vouch ceiling is 5 offers per company per calendar month | SPEC §Vouches · 7 asks for a ceiling and names no number | Open: client to confirm |
| 2026-10-14 | us | Plan prices and caps: Standard free (360 credits; 10 open jobs, 3 projects, 2 rooms), Operator £48 (2,000; 50/20/10), House £320 (12,000; 500/200/100); fee 2.5% on every plan | Prices from the prototype's one price table; caps and credits are our defaults | Open: client to confirm (SCOPE §09 Premium) |
| 2026-10-14 | us | Brand buttons and the Join pill are ink-on-persimmon, not white-on-persimmon as in the prototype; oink-2 lightened to `#c6bdd6` | White on `#FF4D2E` is 3.2:1 and fails WCAG AA; `tests/journeys/screens.spec.ts` runs axe (wcag2a/aa) over every route and would fail | Accepted by SPEC §Every screen · 2 (accessible) |
| 2026-10-14 | us | USDC is a direct-transfer rail: the payer sends to a treasury address with a memo, an operator confirms the hash; release, refund and payout are operator-recorded transfers | SCOPE p4 names crypto as a core payment option; no custody provider is chosen yet (design/08). A provider replaces the adapter, not the flow | Open: client to name the provider and the treasury wallet (`USDC_TREASURY_ADDRESS`) |
| 2026-10-14 | us | "Neobank" is a way to fund the fiat rail (card or bank transfer into Stripe, or a bank transfer confirmed by the operator), not a separate rail | SCOPE p4 "crypto and neobank options"; a neobank account pays like any bank account | Open: client to confirm |
| 2026-10-14 | us | A plan period is 30 days; when it ends without a confirmed payment the company is back on Standard and told (`premium.expire`, daily) | SCOPE §08.1 "purchase"; nothing on the account moves without a payment, and nothing renews itself | Proposed |
| 2026-10-14 | us | Disputes over held funds are decided by an operator (release, refund or split) | SCOPE §09 client input on dispute handling not yet given | Open: client to confirm |
| 2026-10-14 | us | Terms and data policy text is a draft (`1.0-draft`, not material) pending counsel | SCOPE §09 legal notes | Open: client's counsel |
| 2026-10-14 | us | The assistant and the Studio run on the rules engine by default (`ENGINE_ADAPTER=rules`); the Claude adapter is wired and metered but needs the client's key | Design 09; no key supplied | Open: client to supply the key or decide |
| 2026-10-14 | us | The SEO scan checks the site itself; which search engines and assistants to query is not built | SCOPE §08.1 "SEO & GEO" template to be refined with the client | Open: client to name the engines |
| 2026-10-14 | us | Backups are written to local disk (`DISK_DIR/../backups`), encrypted; the off-site copy (R2) waits on credentials | SPEC §Platform · 5; no R2 bucket yet | Open: client/Rohit to provide R2 |
| 2026-10-14 | us | A credential is a link that reads the live record; no downloadable file | SPEC §A company record · 8 "as link or file"; a file would go stale the day it is made | Proposed: link only |
| 2026-10-14 | us | Uploaded files are type-sniffed and size-capped but not virus-scanned (`scan_result` is "clean" by construction) | SPEC §A company record · U1 names scanning; no scanning provider chosen | Open: client to name a provider |
| 2026-10-14 | us | "Invite a specific company instead of posting openly" is read as members-only visibility plus a direct invitation written in the same post (`inviteCompanyId`) | SPEC §Posting · 5; there is no fourth visibility | Proposed |
| 2026-10-14 | us | The work list's row controls cover accept, deliver, confirm and hand-back; counter-offers, questions and hand-on are on the job page | SPEC §The work list · 5 "every move"; a row cannot hold a form for each | Proposed |
| 2026-10-14 | us | The assistant compares two companies by handle; comparing two fields or two periods is a Studio/prices question, not built in the assistant | SPEC §The assistant · 6 | Open: client to say whether the assistant must do it |
| 2026-10-14 | us | Score components are totals (identity, profile, delivery, paying); the history names the event behind each change, but a single point does not link to its job | SPEC §A company record · 2 "each point traceable"; a per-point ledger is a model change | Proposed: history-level traceability |
| 2026-10-14 | us | A new society door kind needs code (evaluator, input enum, form option) as well as a `door_kinds` row | SPEC §Societies · U1 "no new code"; the evaluators are logic, not data | Proposed |
| 2026-10-14 | us | Audit rows are append-only by convention; the database role that revokes update/delete (`pantara_app`) is created on the host, not in a migration | SPEC §Administration · U5; Neon's roles are managed outside migrations | Open: set up with the host |
| 2026-10-14 | us | The `product_mail` consent is stored and nothing reads it: no product mail is sent | SPEC §Terms · 5, U3 | Proposed: honoured by the first product mailing, if any |
| 2026-10-14 | us (SCOPE audit 2) | Figure 6 shows a tick per criterion by issuer and taker; built is one confirmation per side (`confirmations`, design/04) | One signature per side is what releases money; per-criterion ticks are a richer form of the same act | Open: client decides whether per-criterion ticks are wanted in the month |
| 2026-10-14 | us (SCOPE audit 2) | Figure 6 state strip (Open → Held → Delivered → Both ticked → Settled), relative due ("5 days after claim"), countdown clock, Transferable / Split flags | A single state pill and an absolute deadline are built; the strip and the flags are presentation of data that exists, the relative due and transfer are new rules | Strip built 2026-10-14 (`StateStrip`, no Settled without held funds). Relative due, clock, transferable/split: open, client's rule |
| 2026-10-14 | us (SCOPE audit 2) | Figure 9 market lenses "Fits my record", "Re-cut", settled-per-week strip, Disputed row | Sort and field/state filters are built; the lenses need the record match rule, the strip a figure with provenance | Lenses, Disputed row and Save this search built 2026-10-14; settled-per-week strip open (needs a figure with provenance) |
| 2026-10-14 | us (SCOPE audit 2) | Figure 5: 90% band on the score, follower counts | The score shows one number with its causes; the band exists in the stats kernel but is not rendered; company follows are not built (topic follows are) | Band built 2026-10-14 (score.ts `band`, shown on the record). Followers: client decides |
| 2026-10-14 | us (SCOPE audit 2) | Race keeps four boards, faces and opt-in; the prototype's weighted-height toggle, tie-breaks, gap bands and podium are not carried | SCOPE p.4 "leaderboards and competition mechanics from the prototype" read as the boards and opt-in; the mechanics are visual | Open: client decides which prototype mechanics matter |
| 2026-10-14 | us (SCOPE audit 2) | Figure 8 inbox counters and People / Societies / Outside tabs, inline requests, "Book a call" | One list with archive and a separate requests page are built; calls belong to the Workroom (row 1) | Counters and People / Rooms / Societies lenses built 2026-10-14; "Outside" (held messages) and inline requests open; calls with the Workroom decision |
| 2026-10-14 | us (SCOPE audit 2) | The Wire is members-only although SPEC §The feed calls it public | Posts quote jobs and records whose visibility rules need a viewer; a public read-only Wire is possible once the audience rules are confirmed | Open: client decides |
| 2026-10-14 | us (SCOPE audit 2) | The network is lists (edges, reach, path, gaps), not a drawn map | design/06: the drawn map is polish after the month's rail | Open: us, after the month |
| 2026-10-14 | us (SCOPE audit 2) | Social links on the record have acts but no form on Settings | Missed in week 1 | Built 2026-10-14 (Settings → Links) |
| 2026-10-14 | us (SCOPE audit 2) | Joining accepts the current terms by the sentence under the button, without a checkbox | SPEC §Account "accept the terms at signup" | Open: client decides whether a checkbox is wanted |
| 2026-10-14 | us (SCOPE audit 2) | Posting a job is not identity-gated; accepting is | SCOPE "identity checks before work" read as before taking work | Open: client decides |
| 2026-10-14 | us (SCOPE audit 2) | Link previews exist for records; detail pages (job, project, society, invoice) carry only a title | Week 4 polish | Built 2026-10-14: job, project, society, pair, invoice and Studio plan carry title and description |
| 2026-10-14 | us (SCOPE audit 2) | Help is four static answers and a ticket; the operator's reply reaches the member by mail only | SPEC §Help | Answers shown on /help under the ticket since 2026-10-14; static answers remain four |
| 2026-10-14 | us (SCOPE audit 2) | Plan cards promise "network reach N steps"; reach is 3 hops for everyone | The cap was designed, not wired | Open: client decides whether reach is a plan feature; otherwise the line comes off the card |
| 2026-10-14 | us (SCOPE audit 2) | The SEO scan reads a public site URL, not the company profile, and queries no engine | design/09 phase A; GEO needs an engine key | Open: client decides scope; needs keys |
| 2026-10-14 | us (SCOPE audit 2) | Buying a plan on a host without Stripe keys stays "pending" until an operator records the payment | `RAIL_FIAT` defaults to `manual`; Stripe test keys are not yet provided | Blocked: Rohit (Stripe test keys) |
| 2026-10-14 | us (SCOPE audit 2) | VAT is not computed on the fee line; `companies.vat_rate` is stored and unused | Rate and registration are the client's | Open: client decides |

## Platform notes

- 2026-10-14 · First restore drill, local Docker Postgres 16: `npm run backup` (pg_dump -Fc,
  AES-256-GCM with a key derived from APP_KEY, 71,212 bytes) then `npm run restore-drill`:
  restored into `pantara_dev_drill`, migrations equal, ten tables counted equal, 1.1 s,
  recorded in `settings_kv('ops','last_restore_drill')` and shown on `/ops/platform`.
  Production timing is recorded when Neon is connected (week 1 day 5).
