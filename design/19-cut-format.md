# 19 · The cut format: one shape for templates, the model and the plan

Written 2026-10-15 after the first cuts on the host showed two faults: a template matched on two words ("security", "review") and cut
a wallet as an audit; and the model, asked for rows with a title and a type only, answered with no scope and no done criteria, so the
plan carried the same three generic criteria on every row. The SPEC (§The Studio · 2, 6) asks each job for a title, a field, a scope and
drafted done criteria. This note fixes the shape and the rule by which it is reached.

## The shape (`CutRow`, `src/core/ports/engine.ts`)

| field | what it is | limit |
|---|---|---|
| `seq` | order the work happens in, 1..n, dense | 24 rows |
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
sentences, two or three checks, and three to eight rows (never more than twelve), leaving out work the objective does not need yet.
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

With a model configured the Claude engine tries `strong` first (a true fit is cheaper and the same every time), then the model, and
the refusal names the nearest template. Without a key it falls back to `floor`, then refuses.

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

- **Pantara AI marking.** A cut row may carry `ai: { kind, what, aiHours, marketWeeks }` (`CutRow.ai`): `kind` is one of `AI_KINDS` in `cut.ts` (brand identity, logo concept, tokenomics, token image concept, signage concept, research report, supplier research, marketing plan, copy: text or SVG, never photos). The model answers `aiKind`/`aiWhat`/`aiHours`/`marketWeeks` per row; `normaliseCut` keeps a listed kind, drops any other, caps the numbers (200 h, 104 wk) and never marks CP, LE, CM or SC rows (`NEVER_AI`). A row no model marked (a template, the rules engine) is marked from its title by `aiKindOf`, deterministically; a model's empty `aiKind` stands. Hours and weeks are the model's estimate and say so wherever shown.
- **Who does it.** A plan row stores `by: "market" | "ai"` (default market); `studio.setBy {planId, seq, by}` (tier draft) switches it and refuses a posted plan or row, a row that is not AI work and no change. `studio.postPlan` leaves `by = "ai"` rows off the market (and refuses them by name); savePlan/editRows keep the marking as stored.
- **Capital rows.** When the objective needs money it does not say it has, the model adds a ground row in CP: `CAP.EQUITY` with `capital: "equity"` (equity for cash), `CAP.SAFE` or a CP gap row with `capital: "raise"` (a raise or loan). A CP row with no kind is equity when its type is `CAP.EQUITY`, else a raise. Posting a CP row needs an accepted raiser, read as the company's passed investor check (`capitalLock`; there is no separate raiser check yet); without it `studio.postPlan` refuses with the reason, and the board shows the brick locked.
- **Searched facts.** The cut call cannot search the web. The conversation searches first (`WEB_SEARCH_LINE`) and passes what matters as `studio.decompose`'s `facts` (one per line, each with its source url); the cut model reads them inside `<facts>` as data and may name a fact with its source in a scope; it still never prices.

## Priced from the start, and no padding (2026-11-08, user decisions)

- **Every row is priced.** The cut model gives `estimate` (whole units) and `estimateSource` (a searched url, or "estimate") per row; `normaliseCut` stores it as `CutRow.estimate` in minor units (capped at the 10,000,000 ceiling). The plan row starts at that price with `priceFrom: "estimate"`; `estimate()` replaces it with settled work's median where there is enough (`priceFrom: "settled"`, `priceSource: "settled work, N jobs"`); a member's change makes it `"member"`, and clearing it lets settled work fill it again. The Studio asks the budget first (`BUDGET_LINE`) and the cut splits it across the rows, saying in `assumed` when the work cannot be done for it. See DEVIATIONS 2026-11-08. `studio.fitBudget` (`fitRows`) scales only the estimates to the budget in whole units and refuses when settled and member prices leave less than one whole unit per estimate (PR 28 review: the largest row went negative).
- **No padding.** The phases are an order, not a quota: no verify, ship, testing, accessibility, hosting or go-live rows the objective did not ask for; the registry type must name the same work, else a gap row in its field.
- **AI rows check what Pantara AI hands over** (`aiCriteria`): a graphic kind gets a colour SVG with a black-and-white version, a palette with hex codes and a type pairing, and a short guide downloadable with the SVG and PNG; a written kind a written piece covering the scope, sources for every market figure, downloadable as a document. A model's own criteria on an AI row are replaced by these.
