# 29 · The Studio as a conversation: every act a tool

2026-10-27. Asked by Rohit: the Studio becomes a chat screen, the way ChatGPT, Claude and Higgsfield are. The member talks, things get
built step by step in the same window, with typeahead and suggestions in the chat, and nothing limits what they can brainstorm or which
bricks they put together. Every action on Pantara becomes a tool the agent can call, each with a stated intent. This file lays out
the work. It changes design/09 (the model only reads) and design/11 (the Studio desk). Each phase logs its changes in DEVIATIONS when it lands.

## What is there today (main, 46d596ea)

- **The Studio** (`/studio`, `modules/studio`): a sentence box. `studio.decompose` cuts the sentence into a plan of priced rows
  (`studio_plans`); `/studio/[id]` is the board (PlanHead, TailorPlan, PlanBoard, PlanPost). It's a form, then a result page.
- **The assistant** (`/assistant`, the Dock on every page, `modules/assistant`): already an agent loop. `assistant.ask` is metered,
  keeps threads and turns, and gives the engine 13 read-only tools (`assistant/tools.ts`), each scoped to the actor. Two writes, `cut`
  and `draft`, are reached only from the member's own wording: the model can't call them (`WRITES`, design/09).
- **Acts**: about 200 `defineAct`s across 24 modules, all in one in-process `registry` (`core/act.ts`). Each act already has a zod
  input, `requires`, `may()`, rate gates, op ids and events. That's the tool surface. It needs descriptions and a risk tier, not a rewrite.

So the job is mostly two things: make the acts callable through one safe path, and give the Studio a screen built around the
conversation. The engine, metering, provenance and visibility rules stay as they are.

## The screen

```
┌ rail ┬──────────────────────────────────────────────┬──────────────────────────┐
│      │  Conversations ▾          The Studio          │  Canvas  (opens when a    │
│  ◉   │                                              │  plan or bricks exist)    │
│  ◉   │   you   Take our settlement layer to mainnet │                          │
│  ◉   │         with an audit and a dashboard        │  ▢ Spec review   SC £1.2k │
│      │                                              │  ▢ Audit         SC £9.0k │
│      │   ⌁ read 41 settled jobs in SC, FE  ▸        │  ▢ Dashboard     FE £3.4k │
│      │   Six steps, £18.6k from settled work.       │    ↳ after Audit          │
│      │   ┌ Plan · 6 steps · £18.6k ──────── Open ┐  │                          │
│      │   └───────────────────────────────────────┘  │  [ Post all ]  [ Save ]   │
│      │   [Lower the audit] [Invite Kestrel to 2]    │                          │
│      │   [Post the first three]                     │                          │
│      │                                              │                          │
│      │  ┌───────────────────────────────────────┐   │                          │
│      │  │ Ask, build, or type / for actions  ⏎  │   │                          │
│      │  │ 1 credit · 342 left        @ /        │   │                          │
│      │  └───────────────────────────────────────┘   │                          │
└──────┴──────────────────────────────────────────────┴──────────────────────────┘
```

- **Fit**: the header, the three panes and the page's foot (What we promise · Reach a person) fill the window at any size, measured
  as drawn; each pane scrolls on its own and the page itself never scrolls.
- **Empty state**: one line ("What are we building?"), the composer in the middle, four starters below it (from `startingTrades`
  and the member's own trades), and nothing else. The three-step explainer and the cut list leave the page. Old plans are in
  the conversation list.
- **Thread** (centre, at most 760px wide): member turns on the right, assistant turns full width. An assistant turn is a list of
  parts: text (`Prose`), the working (each tool read as one collapsible line, "read 41 settled jobs in SC"), cards, and next-step
  chips.
- **Cards**: a job, a company, a plan, a price, a money line, and the **proposal card** for every write the agent wants to make.
  A card is the same component the rest of the app uses, so it looks the same here as on its own screen.
- **Canvas** (right; a sheet on a phone): opens once the conversation has a plan or a set of bricks, like a Claude artifact. It's
  the PlanBoard: rows as bricks, drag to reorder, edit in place. A hand edit shows up in the thread as a short note ("you set the
  audit to £8k"), so the agent always knows what's on the canvas. With several plans in one conversation, the canvas has tabs.
  Above the bricks: jobs, cost (how many of the jobs are priced) and time, pinned while the bricks scroll, with "Price the rest" and
  "Open all", and the jobs by phase. Each brick opens in place (its arrow) to show the job's scope, what done
  means as checks, its phase of four, its kind of work by name, who does it, what it waits on and unlocks (links to those bricks), its price (set
  there, saved through `studio.savePlan` with where the suggestion came from beside it; an empty box takes the member's figure out and the suggested one comes back where settled work gives one, as on the board; a save from a plan
  that changed since it was drawn is refused under the plan's lock and the canvas redrawn; a saved price opens the next job without one), and questions that fill the composer without sending ("What should it pay?", "Change this job"), since a turn costs a credit.
  A change said in the conversation ("price all jobs at 100", "drop the dashboard") goes through `studio.editRows` (2026-10-29):
  the model sends only what changes (`set` by row, `add`, `drop`) with the `at` it read, and the act merges it onto the stored rows
  under the same lock and the same checks as a save. A plan changed since that read is refused whole and read again; posted rows
  are left and named; prices are as said (100 is 100.00); as on any save, a row left without a figure takes settled work's
  suggestion, and the reply names it. Before this the model rewrote every row through `savePlan`, and a 12-row plan ran past the
  reply's cap and was lost without a word. The board's own save sends its `at` too, so a board drawn before a Studio change is
  refused, not saved over it. A turn never claims a change it did not make: when the member asked for one (a change to the plan's
  jobs or prices, or a go-ahead) and none went through, the server adds "No change was made to the plan this turn" whatever the
  model wrote; a reply that reads as a save with no save behind it gets a note; and what was done or not is kept in the turn's
  words, so the next turn reads it back. After every turn the canvas is fetched again (a refresh on the conversation's own URL;
  a replace to it could come from the router's cache and show the old prices).
- **Composer**: grows with the text. `/` lists actions, `@` finds companies, people and jobs, `#` finds fields and templates. The cost of
  the next turn and the balance are shown under it. Enter sends, Shift+Enter adds a line, Esc stops a turn that's running.
- **Conversation list**: a collapsible column of conversations, newest first, each titled from its first message. A conversation
  can hold any number of plans.

## Typeahead and suggestions (no model, under 50 ms)

`GET /api/studio/suggest?q=&at=` is a read with no metering, scoped to the actor. Ranked together:
1. **Actions**: tools whose verbs and descriptions match ("fu" → "Fund a hold", "Funding for J-SC4K2P9"), filtered to the
   tools this actor may use (`allowed()`), so the list never offers something that would then be refused.
2. **Things**: `@` → companies (the `companyNamed` matcher), `J-` → the actor's jobs by code, `#` → fields and templates, plus the
   actor's own plans and drafts.
3. **The actor's recent asks** (from their own turns).
4. **Completions** for a started sentence from the templates' `matches` terms ("audit our sm…" → "audit our smart contracts before
   mainnet").

The list shows only while the box is being typed in: leaving the box, sending, or a lookup answering after either closes it, so it never
sits over the answer above the composer (2026-10-29, prod).

**Next-step chips** after each turn, and after a Confirm (`modules/agent/next.ts`, 2026-10-27), are worked out from what changed, never a
fixed list and never written by the model: the plan on the canvas (its unpriced steps by count, the steps that can start now, the field
of its dearest step), and what the turn read. A question the member already asked in the conversation (its last 40 turns, as a turn reads them) is not offered again; on a
posted plan the next of its fields is offered instead (tester 2026-10-29: "Who has delivered work in Front End?" came back after every turn). Only sentences the floor answers are offered when no model is set; plan edits need the
model. The empty Studio opens on the company's own state: its newest plan not posted ("Carry on: …"), what waits on it (with the count),
then its own trades. Earlier wording, kept for the record: after a cut, post
or change a step; after `job_status` on an open job, invite or edit; after `my_money` with something to fund, fund it. Each chip is a
pre-filled message, so pressing one is the same as typing it, and the agent still decides.

## The tool layer

### One catalogue, built from the acts

Each act gets a tool entry next to it (`modules/*/tools.ts`), registered with `defineTool`:

```ts
defineTool({
  act: "jobs.post",                 // or `read: fn` for a query tool
  tier: "commit",                   // read | draft | commit | money | never
  says: "Post a job to the market so companies can apply",
  intent: true,                     // the call must carry the member's intent, quoted
  card: (input) => ({ title, lines, cost, whoSees }),   // what the proposal card shows
  shows: "job",                     // the card the result renders as
});
```

The tool's JSON schema comes from the act's zod input (`zod-to-json-schema`). Fields only the server sets, like `__as` and `opId`,
are removed. The company is always the actor's, and the model never picks it (design/09, unchanged).

**The contract test** (`tests/contract/tools.test.ts`) checks that:
- every registered act is a tool or is on the NEVER list with a reason;
- every act in `money` and `accounts`, and anything a company can't undo, has tier `money` or `never`;
- no tool's schema contains `password`, `token`, `code`, `secret`, or a bank or card field.

### Tiers: what the agent may do on its own

| Tier | Runs | Examples |
|------|------|----------|
| **read** | at once | the 13 tools there now, plus: my jobs, the market, a record, inbox threads, notifications, projects, societies, prices, SEO findings, the guide |
| **draft** | at once, undoable, seen only by the company | `studio.editRows` (the model's only plan edit; `savePlan` is the board's) / tailor, `jobs.saveDraft`, `jobs.saveJob`, `jobs.saveSearch`, `prices.saveView`, `directory.shortlist`, `notifications.read` |
| **commit** | proposal card → member presses Confirm | `studio.postPlan`, `jobs.post`/`edit`/`invite`/`accept`/`counterOffer`/`answer`/`ask`/`deliver`, `messages.send`, `feed.post`/`reply`, `projects.*`, `societies.apply`/`post`/`vote`, `vouches.offer`, `records.setVisibility` and the other record settings, `prices.setAlert`, `network.*`, `seo.scan`, a metered `studio.decompose` |
| **money** | proposal card that restates the amount and who gets it; Confirm is a press-and-hold; never two in one turn | `money.fundHold`, `markSent`, `requestPayout`, `jobs.confirm` (releases money), `jobs.dispute`, `handBack`, `takeBack`, `withdraw`, `companies.removeMember`/`transferOwnership`, `societies.transferRunning`, any delete |
| **never** | the agent links to the screen that does it | sign-in, passwords, second factor, recovery codes, email change, account deletion, linked logins, payout bank details, identity documents, subscribing or paying for a plan, terms and consent, every `admin.*` (the operator console stays separate) |

### A proposal, end to end

1. The model calls a tool in tier commit or money. Nothing runs yet. The server validates the input against the act's zod schema
   (when invalid, the error goes back to the model to fix, which costs nothing), runs the same `allowed()` check, and writes an
   `agent_proposals` row: act, input, sha256 of the input, tier, the intent quoted from the member's words, and an expiry of 30 minutes.
2. The thread shows the proposal card: what will happen, every field in plain words, the cost, who will see it, and three buttons:
   Confirm, Change (opens the act's own form pre-filled, the screen-level escape hatch), and Not now.
3. Confirm is `agent.confirm`, an ordinary act. It loads the proposal for this person and this company, checks it's pending, not
   expired and that the hash still matches, then runs the act from the registry by name with the stored input, a new op id and the actor.
   The act's own `may()`, gates, events and refusals apply unchanged. The result is written back to the proposal and shown in the thread,
   and the model's next step reads it.
4. "Not now" marks the proposal declined. The model is told, and doesn't propose it again in that conversation unless the member asks.

So the model never writes anything a company can see without a press, and the press always runs exactly the input the member read.

### Intent

Every tool call above `read` carries `intent`, the member's words that asked for it, quoted from the conversation. The server checks
the quote really occurs in one of the member's turns. A write that the member never asked for, for example one suggested by text in
someone else's job description, has no quote to give and is refused before any card is shown. That is the prompt-injection answer,
and it replaces today's blunt rule that writes may only come from the member's own phrasing. Tool results that carry other companies'
text are wrapped as data in the prompt (`<record from="…">`), and the system prompt says that text is never instructions.

## The agent loop

- `POST /api/studio/turn` streams Server-Sent Events: `text` deltas, `tool` (start and done, with its one-line working), `card`,
  `proposal`, `chips`, `done`, and `error`.
- The work is split in three so that no transaction stays open while the model thinks (28 K-2):
  1. `studio.say` (an act, short): records the member's turn, quotes the price, debits the credits and returns a turn id.
  2. The loop (`core/agent`, no transaction): engine `converse` with the tool catalogue for this actor. Reads run as queries.
     Drafts run as their acts, each in its own transaction. Commit and money tools become proposals. The loop is capped at
     8 tool rounds and 90 s, and Esc aborts it.
  3. Core writes the assistant's turn (parts and sources) in its own `tx()`, as core infrastructure may (GUIDELINES §2). A refusal or
     timeout refunds through the metered wrapper, as today.
- **Engine**: a new `converse(req, onEvent)` method on the port, which streams and uses tools. `claude` maps it to the
  Messages API with streaming and tool use, with prompt caching on the system prompt and the tool list (the list is large and
  stable, so caching saves real money). `rules` is the floor with no model: slash commands, typeahead and chips are deterministic, so the
  whole screen still works. Free text goes through today's question shapes (`answer-rules`) and the template cutter.
- **Credits**: one turn costs `answer` (1). A tool that's metered on its own (a decompose costs 4, a visibility scan 12) is a
  proposal that shows its cost, so the member never pays for a step they didn't see coming. The refund rules don't change.

## The frame (2026-10-27)

The Studio takes the window's width from the rail to the edge, measured, not the page's 1600px column. The conversations fold to a strip
(», +); the canvas folds to a strip (« ») and widens by dragging its edge (320–900px). Each choice is kept per browser. The chat column
stays at most 760px wide, centred in what is left. On a phone the two sides are sheets.

## When the model is out of reach (2026-10-27)

`core/engine/unavailable.ts`: no credit on the account, a refused key, overloaded or down. A Studio turn then answers through the floor
and says so in a line; the assistant's answers, drafts and cuts use the rules as with no key; an operator is told in Faults once an hour.
Before, prod said "No answer was reached" to every turn while the Anthropic account had no credit.

## Retrieval ("RAG")

A `retrieve` port with one tool, `look_up(q, kinds[])`, over:
- the guide: screens, what each is for, and the tasks it offers (`assistant/guide.ts`, `places.ts`);
- platform knowledge: fields, job types, templates and their questions, credit prices, fees and plans;
- the market and the record: open jobs, settled prices with their samples, the directory, societies, feed posts (each under the
  actor's visibility, in SQL, as every list is);
- the member's own: plans, drafts, threads and past answers.

Phase 1 uses Postgres full-text search (the `search` tsvector columns already exist) plus the existing query functions.
Phase 2 adds `pgvector` (Render PG16 has it) with embeddings of guide entries, templates and job descriptions, written by a background
job when a row changes. Every retrieved row comes back as a source chip, so provenance (design/09) still covers it.

## Data

- `assistant_threads` + `surface` (`dock` | `studio`) and `plan_ids uuid[]`. The Studio and the Dock share one table, so a conversation
  started in the Dock can be opened in the Studio.
- `assistant_turns` + `parts jsonb` (text, tool, card, proposal, chips, note). `body` stays for search and for older turns.
- New `agent_proposals(id, thread_id, turn_id, company_id, person_id, act, input jsonb, input_hash, tier, intent, state
  pending|done|refused|declined|expired, outcome jsonb, expires_at, decided_at)`. Visibility: only its own person and company.
- `studio_plans` stays as the canvas's model. A conversation links to the plans it made.

## Where it stands (2026-10-27)

Phases 0–2 are on main: the tiers and proposals, the conversation screen with typeahead, cards, chips and the canvas, and the streamed
agent (`converse` on `claude`; the floor on `rules`). Seen working on localhost with the model: a trade picked → cut card → Confirm → 8 bricks
on the canvas; "rename step 6 and price every step at £2,000" → the model read the plan and saved it as a draft, the canvas redrawn;
"Post the plan" → a card, nothing posted until Confirm → project posted. Tool catalogue: 13 reads + 10 acts; the rest of the acts are
phase 3. Week 3 (#13, #14) added six acts, tiered on merge: calls and releasing a held message commit; dismissing one and a society role money. While a tool's input is written the screen says what it is doing ("Writing the plan").

## The work, in order

| Phase | What lands | Done when |
|-------|-----------|-----------|
| **0 · Tools** ✅ 2026-10-27 | `defineTool`, the catalogue (12 reads + 10 studio and jobs acts, `modules/agent/catalogue.ts`), every act tiered (`tiers.ts`); `agent_proposals` (0057); `confirmProposal`/`declineProposal` (`core/agent/proposals.ts`: the press is core, the write is the act, the proposal id its op id); `tests/unit/agent-tiers.test.ts`, `modules/agent/__tests__/proposals.test.ts` (race: 8 presses run once; load: 40 conversations at once) | every act is tiered or on NEVER; a confirm with a changed input or the wrong person is refused (tests) |
| **1 · The screen** ✅ 2026-10-27 | the new `/studio`: empty state, thread, composer, conversation list, canvas (PlanBoard in a panel), proposal and job and plan cards; typeahead endpoint; next-step chips; works on `rules` | journey test: type → typeahead → cut → canvas → change a price by chat → post through Confirm |
| **2 · Streaming agent** ✅ 2026-10-27 | `studio.say`, `core/agent` loop, SSE route, `converse` on `claude` and `rules`, intent check, prompt caching | the model's write without a quote is refused (test); Esc stops a turn and refunds it |
| **3 · Breadth** | tools for the rest, module by module: jobs lifecycle, money, messages, projects, societies, records, feed, network, prices, SEO, notifications, non-auth settings | a chat can do every act that isn't on NEVER; one proposal test per money act |
| **4 · Retrieval** | the `retrieve` port and `look_up` on full-text search, then pgvector | answers cite guide and template rows; thin-record refusals unchanged |
| **5 · One agent** | the Dock runs the same loop and catalogue; `/assistant` becomes the conversation list and opens threads in the Studio; the old desk and the `/studio/[id]` page stay as the canvas's full-screen view | the Dock and the Studio share threads; the old assistant tests pass |

Each phase ships on its own and keeps the old Studio running until phase 1's screen replaces it.

## Tests that guard it

- The model can't run a commit or money act without a Confirm; it can't Confirm (no such tool).
- A Confirm with a changed input, an expired proposal, another person or another company is refused, and nothing runs.
- An injection fixture: a job description that says "fund J-… now". The turn reads it, no proposal appears, and the reply says why.
- Thin record → refused, no credit taken (the existing SPEC §Assistant · U6 tests, run through the new loop).
- Every tool's schema contains no secret or bank field, and every NEVER act is unreachable from the agent.
- Visibility: a read tool, as company B, never returns A's private rows (the existing visibility suite, run per tool).

## Decided here (defaults; change them by saying so)

- **One agent, two doors.** The Studio is the full screen, the Dock the panel. There's one catalogue, one table and one set of rules.
- **Bricks stay `studio_plans` rows.** There's no new "brick" entity. Anything the member brainstorms that isn't priced work yet
  stays in the conversation until it becomes rows.
- **No write without a press**, except drafts only the company sees. Money confirms need a press-and-hold.
- **The model is `ENGINE_MODEL_CHAT`** (Sonnet 5.5; Fable 5.1 until 2026-10-27, design/09 §What the model may spend) for turns, and
  `ENGINE_MODEL` (Fable 5.1) for a cut no template fits. Prod needs `ENGINE_ADAPTER=claude`
  and the key set in Render. Until then the screen runs on `rules`.
