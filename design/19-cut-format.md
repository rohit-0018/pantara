# 19 · The cut format: one shape for templates, the model and the plan

Written 2026-10-15 after the first cuts on the host showed two faults: a template matched on two words ("security", "review") and cut
a wallet as an audit; and the model, asked for rows with a title and a type only, answered with no scope and no done criteria, so the
plan carried the same three generic criteria on every row. The SPEC (§The Studio · 2, 6) asks each job for a title, a field, a scope and
drafted done criteria. This note fixes the shape and the rule by which it is reached.

## The shape (`CutRow`, `src/core/ports/engine.ts`)

| field | what it is | limit |
|---|---|---|
| `seq` | order the work happens in, 1..n, dense | 25 rows |
| `typeCode` | a code from the registry (`job_types`), exactly; or a `gap` row with its field | |
| `title` | what is delivered, a noun phrase with its qualifier, no verb at the front | 160 |
| `phase` | `ground` → `build` → `verify` → `ship` | |
| `scope` | one to three sentences: what is in, what is out, what it is built against | 600 |
| `criteria` | two to five checks the poster can make at handover: a number, a document, a passing run, a signed thing | 5 × 200 |
| `dependsOn` | seqs it cannot start before; only earlier rows | |

The phases give every cut the same spine: verification rows depend on what they verify; a ship row depends on the verification that
clears it; ground rows (an entity, an opinion, a schedule, an identity) come first. `FORMAT_RULES` in `src/core/engine/cut.ts` says this
in words, and the model reads it verbatim.

## Simple bricks (2026-11-03, client: "simple bricks")

The model is asked for less than the ceilings above allow (`SIMPLE` in `cut.ts`): a title of at most seven everyday words a business
owner understands ("Security audit of the contracts", not "Stateful invariant suite against the core"), a scope of one or two short
sentences and two or three checks. A row is small enough to be checked and paid for on its own, and no smaller (Checklist 17–21, 2026-12-15): work splits only for
a different doer (Pantara AI, a person, a licensed professional, the owner), a different start (it waits on something, or something waits
on part of it) or a different risk; one doer's work is one row with its parts as checks (a person-built website, a logo), repeating work
is one row saying how often, and a person's row is about an hour or more unless it only checks and signs. A plan aims for 5–15 rows
(`SIMPLE.planRows`), never padded; past about 25 (`LIMITS.rows`, the ceiling, raised from 24) the cut makes the first plan whole (a first site or release with its fit-out, equipment, licences, fire risk assessment and insurance; QA 15 Dec Q15-9) and
names the further plans in `leftOut`. Running several plans in one project is Checklist 35/53 (design/DEVIATIONS). Since 2026-12-14 the plan's `studio_jobs` cap no longer cuts rows
off: it counts a project's jobs and the rows past it are shown locked until an upgrade (design/06, `studio/locks.ts`).
Technical detail lives in the scope and checks, never the title. A model cut is held to three checks after `normaliseCut`; a template
keeps what its author wrote, and a hand edit can still reach the ceilings. The written-up trades in `db/seed/system/cuts*.ts` still use
specialist titles; rewriting them in plain words waits on the client's wording for the ten brick types (open question in DEVIATIONS).

## One door: `normaliseCut()`

Every cut, from a template or from the model, passes through `normaliseCut(rows, registry)` before it becomes a plan:

- rows whose type is not an active registry code are dropped, unless they are `gap` rows with a real field;
- titles are trimmed, scope and criteria capped, duplicate type+title rows removed;
- rows are placed in a stable topological order (a hand-ordered template comes out as written), a loop is broken at the row written
  first, dependencies are renumbered to the dense 1..n.

So nothing invented survives, and a plan never holds a dependency on a row that is not there. `parseDecomposition` (the model's path)
is the same function behind a zod check of the outer shape.

## The bar a template must clear (`src/core/engine/rules.ts`)

A template's `matches` are terms. A term of the trade ("audit", "sequencer", "airdrop") weighs 1; a plain word that collides with
English ("review", "ship", "launch", "chain") weighs 0.35. `coverage` = matched weight / total weight.

| bar | who uses it | rule |
|---|---|---|
| `floor` | the rules engine (no model) | two terms, one of the trade: the prototype's rule, because a near fit beats a refusal |
| `strong` | an engine with a model | one term of the trade, and coverage ≥ 0.25 or three terms of the trade |

With a model configured the Claude engine never answers from a template (2026-11-14: a matching template ignored the member's answers).
The nearest template that clears `floor` goes to the model in the user message as "a written-up plan for similar work, a starting
point and not a rule". A trade the member picks by name is still cut as written (`cutFromNamedTemplate`). Without a key the engine falls
back to `floor`, then refuses; with a key and the model out of reach after one retry it answers `error` with reason `model-out`.

## What the model is given

The system prompt is: the format rules; the registry as `code — field — name`; up to three platform templates as worked examples in
the exact answer shape; the refusal rule. The answer is structured output (`output_config.format`, a JSON schema with
`additionalProperties: false`), not a forced tool call: Fable 5.1, Opus 5.5 and Sonnet 5.5 reject `tool_choice: tool|any`. The
model also names the cut (`trade`, `title`), and the plan shows "Cut by the model: <title> · <model>".

**Work of any kind (Rohit, 2026-11-07: "open for any kind").** Every field is open, and **Other work** (`GN`, one type `GEN.JOB`)
takes whatever no other field covers. The refusal rule is now narrow: the model returns no rows only when the objective is not work
at all (a question, a greeting) or is unlawful or meant to harm someone. It no longer refuses a goal because no field covers its
heart (the bakery rule of 2026-10-24, S2): a need with no registry type is a `gap` row in the field it belongs to, or in Other work.
Job drafting follows the same rule. A plan of only general jobs can be kept as a company's own trade. The rules engine (no model)
is unchanged: with no template that fits it still refuses rather than guess.

## Writing a template

A template is a trade written up once, in `db/seed/system/cuts.ts` for the platform's own or in `cut_templates` with a `source` for a
member's. Its `matches` should be mostly terms of the trade, with plain words only where they truly mark it; its rows follow the shape
above, in the order the work happens, each with a scope and criteria a stranger could check. `seed:system` upserts the platform
templates by label.

## Open

- An operator act that writes a model cut up as a template after a member has posted it, so the library grows from real work.
- Member-written templates (`source` = the company's handle) exist in the table and in the engine; there is no screen for them yet.

## AI and capital rows (2026-11-07, client call P8, P12, P13)

- **Pantara AI marking.** A cut row may carry `ai: { kind, what, aiHours, marketWeeks }` (`CutRow.ai`): `kind` is one of `AI_KINDS` in `cut.ts` (brand identity, logo concept, design concept, tokenomics, token image concept, signage concept, research report, supplier research, marketing plan, social content, copy, business plan, financial model, strategy, technical spec, web prototype, document, code: text, SVG, an HTML prototype, or code written whole with its tests, never photos). Which rows: `aiMode(field, title)` (client call 2026-11-07, "not limited to logos"): never in LE, CM, SC, CP, IT or CT; a written piece, model or prototype (a plan, strategy, spec, report, research, roadmap, business or financial model, prototype, mock-up) in any other field unless it is a licensed product (an insurance plan); never physical, on-site or relationship work (events, venues, shoots, printing, stock, equipment, hiring, outreach, partnerships, licences, premises, installs, launches); code first (client 2026-11-30, `isCodeRow`): a contract, back end, API, script, bot or indexer in PR or FE is `code`, made in full, unless the title deploys, launches, hosts, audits or reviews it, or is a desk piece about it (a spec, an architecture); a code row cut before this, with no marking, reads as `code` (`aiRowOf`) and `studio.setBy` marks it so when switched; a code piece is built and its tests run in an E2B shell sandbox before anyone sees it (`studio/code-check.ts`: Node.js 22 and Python 3.13, packages from npm or PyPI, `npm install && npm test` or pytest), a failure going back to the model to fix up to three times, and the piece ends with a "Checked in a sandbox" section saying it passed, still fails with the output, or why it could not run; then the old rules (hard builds never, screens previewed, DS/RS/GR/TK/GN made). Posts, newsletters and captions in those fields are content Pantara AI writes even when the title names a launch or an event ("Launch-week social posts"; live 2026-12-12: the launch word had sent them to the market and the Studio told the member it could not write them); printed, distributed or filmed ones stay the market's. A row stored with no Pantara AI card (cut or added under older rules) whose title names a piece Pantara AI makes is offered to Pantara AI when today's rules allow it (`aiRowOf`; `studio.setBy` stores the kind the rules give it when the member switches it); it stays the market's until then, and a generic title still follows the model's silence (live 2026-12-12). A title-marked row with no listed word is `document`. A job added by hand (`studio.editRows` `add`) is marked by the same rule. The model answers `aiKind`/`aiWhat`/`aiHours`/`marketWeeks` per row; `normaliseCut` keeps a listed kind, drops any other, caps the numbers (2 h, since Pantara AI is near-instant, client call 2026-11-21; 104 wk) and never marks CP, LE, CM or SC rows (`NEVER_AI`). A row no model marked (a template, the rules engine) is marked from its title by `aiKindOf`, deterministically; a model's empty `aiKind` stands. Hours and weeks are the model's estimate and say so wherever shown.
- **Code by type and scope, not only the title** (client chat 2026-12-07). A Protocol Engineering or Front End row is code Pantara AI writes when its title names code, or its type code is a contract, client, bridge, indexer or keeper (`CODE_TYPES`), or the model marked it `code` and its scope names code; the title still rules out an audit, a deployment, hosting or a spec, and Infrastructure, Security and a token launch are never code. `aiMode`, `isCodeRow`, `aiAllowed` and `aiKindOf` take `RowFacts { typeCode, code }`, which the board, setBy, posting, AI work and project figures pass from the stored row, so a short display title never loses a code row its Pantara AI marking. Tests: `core/engine/__tests__/marking.test.ts`. Some types are a person's whatever the title says (`HUMAN_TYPES`: a token launch and distribution, UGC creator videos). In Other work only (`GN_HANDS`), hiring ("Baristas hired"), a till, card readers, point of sale and payroll (not a payroll product's site) are never Pantara AI (2026-12-09: they were marked AI in the starter-template count). The plan's default `by` reads the same facts as the board. Every reader of a stored row builds its facts with `rowFacts` (type code, and a `code` marking only while the scope still names code; a bare "contract" next to agreeing, signing or a supplier is a legal one), so a row renamed by hand is not run as code from a stale marking. Posting puts on the market a row saved to Pantara AI that the rules no longer give it, so it is never stuck (review of #61).
- **AI drafts, then a solicitor checks and signs** (call 2026-12-07; Checklist 18.3, 29). Legal and regulated documents are Pantara AI's drafts (`DRAFT_POLICY` in `core/engine/cut.ts`): terms, a privacy or cookie notice, an engagement letter, a contract or agreement between named parties (client, supplier, employment, consultancy, shareholders', NDA, data processing), a business's written policies (refunds, complaints, data protection, health and safety, anti-money laundering) and its staff handbook. A smart contract, a lease, a licence or a filing is not a draft. A row that names the person's half (check, sign, review, advice, negotiate, filing, agree, compare, research, find, set) before any drafting is the market's; "drafted, ready for a solicitor's check" is the draft. Booking, cancellation, membership, class, sales, delivery, customer and client terms or policies are drafts too, and the short and the working title are both read (QA 2026-12-14 F). `withPolicyReview` (applied in `studio.decompose` and `studio.tailorPlan`) adds one Market row, "Check and sign the legal documents" (LE, verify, a solicitor's sign-off with their practising number), waiting on every such draft in the plan; the cut prompt asks for the same two rows. Not added when the plan has a legal review or a check-and-sign row already, or is at its brick cap: it never pushes out work the member asked for. Security work has no such row because Pantara AI never takes it (`MARKET_FIELDS`).
- **A person checks the forms on a site Pantara AI builds** (Checklist 20.1). `withFormCheck` (`core/engine/cut.ts`, applied after `withPolicyReview` in `studio.decompose` and `studio.tailorPlan`) adds one Market row, "Check the website's forms" (FE, verify), waiting on every website Pantara AI makes whose title, scope or checks name what it takes from visitors (a contact or enquiry form, a booking request, a sign-up, a newsletter or waiting list, a payment). A site that only shows the business gets none, and so does a site the market builds (its developer delivers working forms). Not added when the plan has a forms check already, or is at its brick cap. A title that names checking or testing forms is never Pantara AI's (`FORMS_TRIED` in `aiMode`). Tests: `core/engine/__tests__/form-check.test.ts`.
- **What the member named, and what premises cannot open without, keep their own rows** (QA 15 Dec Q15-2, Q15-8, Q15-9). `withOwnerActs` (`core/engine/cut.ts`, last in `studio.decompose`): each owner's act named (bank account, VAT, PAYE, Self Assessment, Corporation Tax, ICO fee, AML supervision, a tax ID abroad, food registration, signing the lease, a personal licence) and not already a row is a "You" row after the ground rows, never priced, posted or locked, so added even past 25; a decline is read per part, by "already…", "don't/won't…", "no need", "skip", and a pronoun ("but I don't want one") cancels the part before. A goal naming premises open to the public, with a premises or fit-out row, gets the fire risk assessment and insurance before the ship rows; named content gets a Pantara AI row last; past 25 those go to Left out. A licence the Market applies for says "A licensing agent applies; you are named as the licence holder." Seqs, dependencies, the basis and "job N" in the cut's words follow.
- **"You" jobs: work only the owner can do** (Checklist 22-23). `ownerTask` (`core/engine/cut.ts`) names the owner's own acts: opening the business bank account (the opening itself: "set up bookkeeping with the bank account's feeds" is not), signing the lease, registering the business (a title that starts with it; a company set-up with its paperwork stays the market's), registering for VAT, PAYE, Self Assessment or Corporation Tax ("Register the company for tax" included; "Register the business, practice or firm for tax" gets both the Corporation Tax and the Self Assessment page), a standalone food business registration, paying the ICO fee, AML supervision (HMRC's checklist and link only when HMRC is the supervisor; a professional body named, or no body named (a plain "Register for AML supervision"), gets GOV.UK's "who needs to register" page, QA 2026-12-14 B), the Xero or QuickBooks partner sign-up, signing off the books or approving and submitting a return, and calls for referrals. A title that drafts, prepares, compares, researches, reviews or negotiates any of these is not the owner's act. Each comes with what to have ready and the official pages (GOV.UK, the ICO, Xero; each link checked 2026-12-14). Such a row is stored `by: "you"` (`planRows`, and `withDoer` on every save or added row, so a row renamed to the owner's act becomes theirs and one renamed away goes back to the market): `aiMode` is null, it carries no price and counts in no cost (the estimate, Insights, `planMoney` and the Studio's read of a project all leave it out; a row after it waits for its Mark done), it takes no place in the plan's job limit (`lockedSeqs`), `studio.postPlan` never posts it (refused by name, code `yours`) and `studio.setBy` will not move it. The board card carries `yours { done, ready, links }`; the map word is "Yours" until the owner presses Mark done (`studio.markYours`, `doneAt`), then "Done". "Run this project" lists them under "Yours to do". The cut prompt asks for each as its own row with a plain title. Tests: `studio/__tests__/yours.test.ts`. Outside the UK (`abroadIn`: the plan’s goal, why or assumptions name a country or city abroad; "Northern Ireland" is the UK, nationality words never count) the board shows `ownerTaskIn`: the GOV.UK and ICO pages are left off and the UK words (Government Gateway, National Insurance, HMRC) become plain ones (live check 2026-12-15: a restaurant in Málaga was sent to GOV.UK).
- **Who does it, and why** (Checklist 29, built 2026-12-16). Every job carries `doer` (`studio/doer.ts` `doerOf`): who does it (Pantara AI, a
  person on the Market, a developer with Pantara AI's preview, a licensed professional, investors, or You) and one plain sentence why. The
  sentence comes from `aiReason` (`core/engine/cut.ts`), the same checks in the same order as Pantara AI's switch (`aiMode` is its
  mode), so the reason never says one thing while the switch does another: "Trades work is done on site by a tradesperson", "It takes
  payments, bookings or accounts, so a developer builds it; Pantara AI makes a clickable preview for them first", "Only the owner can do
  this … never posted to the Market". A legal draft names the solicitor's job that checks and signs it, and that job names the drafts
  and the licence it needs. It shows on every opened job (the Studio board and canvas, the plan page's Jobs tab as a chip and a line, the project map's job panel) and on the project's job rows
  ("Who does it: …", the owner's own as "You", no longer "Market"), and the chat's `studio_plan` gives each row's doer as written.
  In-House (Checklist 29: "If an In-House service can do it, it's In-House") waits on the client's list of In-House services and
  prices (OPEN-ASKS D-4); until then no job is In-House.
- **Full working title, short display title** (call 2026-12-07, Jamie 05:22: "short titles lose the detail the engine needs"). The model writes `title` (at most seven everyday words, what the board and the Market show) and `workTitle` (the deliverable first with the specifics, up to 20 words). `normaliseCut` keeps `workTitle` only when it differs from `title`; the plan row stores it. `rowFacts` carries it, and `aiMode`, `isCodeRow` and `aiKindOf` read it over the short title, so eligibility, the code marking and the kind follow the full title everywhere a stored row is read (board, setBy, posting, project figures, AI work). Pantara AI's brief (`aiRowOf().workTitle`, the quote and the run) is the working title; the piece keeps the short title as its name. A member who renames a row (`studio.editRows` with a new title) drops the working title: their words are the truth from then on. Undo puts it back with the old title (`before` carries `workTitle`; only `__exact` may set it). A board save (`savePlan`, split, merge) keeps it on every row whose title did not change. The piece's form (photo, drawing, site, text) is chosen from the working title too; a stored preview marking left from an old working title on a row the rules now make whole is read as the kind its title names. In the cut, the move of a trade from Other work to Construction & Trades reads both titles; the filters that drop contingency rows, milestones and colour-only rows, and the fixed UK filing fees, read the short title on purpose (they match exact short phrases). Template and rules-engine rows have no working title and read as before. Tests: `core/engine/__tests__/marking.test.ts`, `studio/__tests__/marking.test.ts`.
- **Who does it.** A plan row stores `by: "market" | "ai"` (default market); `studio.setBy {planId, seq, by}` (tier draft) switches it and refuses a posted plan or row, a row that is not AI work and no change. `studio.postPlan` leaves `by = "ai"` rows off the market (and refuses them by name); savePlan/editRows keep the marking as stored.
- **Capital rows.** When the objective needs money it does not say it has, the model adds a ground row in CP: `CAP.EQUITY` with `capital: "equity"` (equity for cash), `CAP.SAFE` or a CP gap row with `capital: "raise"` (a raise or loan). A CP row with no kind is equity when its type is `CAP.EQUITY`, else a raise. Posting a CP row needs an accepted raiser, read as the company's passed investor check (`capitalLock`; there is no separate raiser check yet); without it `studio.postPlan` refuses with the reason, and the board shows the brick locked. With no amount from the member, the plan sets the raise to what the other jobs add up to, or only what they cost past the budget, and adds that as an assumption (`suggestRaise`, client call 2026-11-21, 01:19:41).
- **Official fees (client call 2026-11-21, 01:14:29).** In GBP, a model row whose title is only one UK filing (a company set-up at Companies House £100, a confirmation statement £50, the ICO data protection fee £52) takes that fee with its gov.uk / ico.org.uk source, whatever the model guessed (`FIXED_FEES`, `fixedFees` in `cut.ts`); a bundled title ("and", a comma, "incl.", articles, an agent), a place abroad or another currency keeps the estimate. A fee is never replaced by the settled median nor scaled to fit a budget (`isFixedFee`); Pantara AI rows are paid in credits and stay out of the plan's money and the budget fit (review 2026-11-23). Every other price rests on the assumptions, which name the facts that move it; the Studio asks those (where, how big, the finish) before the cut (`PRICE_ASK`, `loop.ts`).
- **Searched facts.** The cut call cannot search the web. The conversation searches first (`WEB_SEARCH_LINE`) and passes what matters as `studio.decompose`'s `facts` (one per line, each with its source url); the cut model reads them inside `<facts>` as data and may name a fact with its source in a scope; it still never prices.

## Priced from the start, and no padding (2026-11-08, user decisions)

- **Every row is priced.** The cut model gives `estimate` (whole units) and `estimateSource` (a searched url, or "estimate") per row; `normaliseCut` stores it as `CutRow.estimate` in minor units (capped at the 10,000,000 ceiling). The plan row starts at that price with `priceFrom: "estimate"`; `estimate()` replaces it with settled work's median where there is enough (`priceFrom: "settled"`, `priceSource: "settled work, N jobs"`); a member's change makes it `"member"`, and clearing it lets settled work fill it again. The Studio asks the budget first (`BUDGET_LINE`) and the cut splits it across the rows, saying in `assumed` when the work cannot be done for it. See DEVIATIONS 2026-11-08. `studio.fitBudget` (`fitRows`) scales only the estimates to the budget in whole units and refuses when settled and member prices leave less than one whole unit per estimate (PR 28 review: the largest row went negative).
- **No padding, nothing missing.** The phases are an order, not a quota. A plan holds every job the goal cannot be reached and put into use without (a restaurant's licence, an app's hosting, an audit before a contract holds money) and nothing the member did not ask for and the goal does not need; what the member has, does themselves or does not want goes in `leftOut` (2026-11-14). The registry type must name the same work, else a gap row in its field.
- **AI rows check what Pantara AI hands over** (`aiCriteria`): a graphic kind gets a colour SVG with a black-and-white version, a palette with hex codes and a type pairing, and a short guide downloadable with the SVG and PNG; a written kind a written piece covering the scope, sources for every market figure, downloadable as a document. A model's own criteria on an AI row are replaced by these.

## What a cut rests on (2026-11-14, client: "not why 7 jobs, why these jobs")

The member's answers reach the cut verbatim. The server reads every question the Studio asked (an assistant turn's `ask` part) and the
member's next message, and builds the brief (`agent/brief.ts`: `BriefItem { q, a, state: answered | unknown | skipped }`); `callTool`
sets it as `studio.decompose`'s `__brief`, which the model can neither see nor forge. `cutMessage` numbers the brief, states the budget
and the currency, the plan's `studio_jobs` cap, and the near template, each as data.

The model answers, besides the rows, `summary`, `answers` (one per answered question: what it changed, and the jobs), `assumptions`
(each question not known or skipped, and anything else it chose: what, how to change it, the jobs), `leftOut` (what and why) and
`startUp` (Checklist 28: for a business that sells, what one item is, its price and cost, sales a month at first and once settled, the
months between, rent, other running costs, deposit and first stock; a figure from the facts given keeps its url and reads as a source's,
any other is assumed; `startUpOf` keeps only plain amounts and known keys, and the plan keeps them as `economics`; with them
`usualPayback`, Checklist 30: the months a business like this usually takes to pay for itself, low to high with its source, 0 and 0 when
not known, kept as `economics.usual` and shown beside the plan's own payback, design/08 "Research you can trust"), and on
every row `from` (one to three reasons: an answer by number, an assumption, or the goal). `parseDecomposition` checks it against the
brief (`basisOf`): every answered question has its one entry, an index that is not an answer reads as an assumption, every job number
follows its job through `normaliseCut`'s renumbering, and no sentence argues the count of jobs ("one fewer", "N jobs because") or states
the plan's total (`said`). The plan stores it in `studio_plans.basis` (migration 0083) with the brief and the budget; `why` and `assumed`
are written from it for older readers. A hand edit keeps the basis and moves each job's reasons with it; a template cut's basis names the trade.

Second pass, from 44 live runs judged by industry (2026-11-14): the brief also carries the options shown and not picked (`offered`), and the
cut adds no job for a declined option unless the goal cannot be reached without it, saying so; an answer's jobs are taken from the rows whose
`from` cites it; `leftOut` never names a job the plan has; a row another row waits on is never dropped as a milestone, and "launched",
"opened" or "goes live" beside work words (pool, mint, audit, test, release, bounty) is work. The rules name what premises open to the
public, an app holding personal data, a contract holding others' money and a pool launch cannot go without; money paid out (fees, prizes,
liquidity) is a cost, not a job; hosting comes before the build it serves; and the model checks its explanation against its rows before
answering. The Studio, not the model, states the total against the budget; "over £X" is a floor.

The call is streamed at effort medium with up to 16,000 output tokens, retried once when cut off or unreadable, and runs before the
act's transaction opens (`prepare`), under a three-minute bound.

## Timing (2026-11-14, client call 2026-11-13: "timing is not accurate at all")

A brick's weeks (`jobWeeks`, `board.ts`): the member's own, else settled work's median, else the cut's `marketWeeks` for a Pantara AI row, else its size: the price over a freelancer's or small firm's week (`WEEK_RATE`, 2,000 in whole units) to the half week, at least a week for ground work and half a week otherwise, at most 12; a row with no price keeps its phase's default (`PHASE_WEEKS`). A row set to Pantara AI adds nothing to the plan's end-to-end time: it is made in minutes. `aiHours` is still asked for and kept but no longer shown. Open: a `marketWeeks` for every row (not only AI rows) needs a slot on `CutRow` and `PlanRow` and the mapping in `acts/plan.ts`.

## Kill gates (2026-11-29, client feedback in writing)

"A great validation template actively tries to save the founder from building a bad product: run a £250 landing-page smoke test first;
only unlock Launch if conversion > X%." A row may carry `gate: { measure, pass }`: what is counted and the figure that says go
(`CutRow.gate`, `core/ports/engine.ts`). The model writes it as `gateMeasure` / `gatePass` (strict schema, empty when none) and a template as
`gate`; `normaliseCut` keeps a gate only with both halves, 160 characters each. `FORMAT_RULES` asks for one early cheap test of demand
(a landing page with sign-ups, a pre-sale, a small ad test) when the goal is a new product or business with no proof of demand, with the
costly rows depending on it; never for an existing business's work or when the member said they have proof.

The plan row keeps `gate` and its `result` (`passed` | `failed`, `PlanRow`). `studio.decideGate` (`studio/acts/gate.ts`, `job.poster`, tier
commit) records it. `studio.postPlan` refuses any row with an untested or failed gate upstream through `dependsOn` (`studio/gates.ts`
`gateWhy`, code `gated`), naming the test row and its pass figure; the test row itself and rows outside it post as before. The brick shows
"Test before spending" with what is counted, the pass figure, how many jobs wait and the result, and the owner's "It passed" / "It did not
pass" (`agent/ui/board/GateBlock.tsx` in `BrickBody`). Tests: `studio/__tests__/gates.test.ts`, `agent/__tests__/gate-block.test.tsx`.

Not yet: the written-up templates carry no gates (each needs a researched pass figure); a gate is not editable by hand on the brick
(ask the Studio to change the plan); saving a plan as a template drops its gates.

## UGC creator rows (2026-11-29, client feedback in writing)

Buying or selling social media accounts breaks the platforms' terms and puts the payment rails at risk; the same demand (reach on TikTok,
Instagram, YouTube) is met by creators. Job type `GRO.UGC` "UGC creator videos" (Growth, `db/seed/system/fields.ts`, seeded by
`npm run release`), and a line in `FORMAT_RULES`: never a row to buy, rent or sell accounts, followers or engagement; reach is a UGC creator
row (creators film the product, posts run as creator ads from their accounts with their permission) or the member's own accounts. A ban on
posting such a job by hand is the client's to decide (OPEN-ASKS). Test: `core/engine/__tests__/ugc-rows.test.ts`.
