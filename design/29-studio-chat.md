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
  and the member's own trades), and "Start from a template" under them. The three-step explainer and the cut list leave the
  page. Old plans are in the conversation list.
  - **The starters turn on their own** (Kirill 2026-11-22): a first swap after 1.5s, then one slot every 2.2s (`agent/ui/rotation.ts`),
    from a pool of up to 60 (the asks in `ui/studioCan.ts` and every template). Focus in the composer does not hold them (it
    focuses itself on load, so for a real member they never moved); typing, or the pointer or keyboard focus on them, does.
    Under reduced motion they still turn, as a plain swap with no slide (68d91e62).
  - **Templates** (`studio/ui/templates`, `studio/template-queries.ts`): a card per platform template in `cut_templates` (its
    scene, the Pantara template badge, the field, its bricks as blocks in their fields' colours, and
    cost, time and coverage marked "est."; cost and time come from settled jobs per field where there are enough, else a band
    per brick; coverage is `confidence`), six at first with "Show all" and a field filter. The scene (2026-11-23, Kirill: "imagery or
    animation can vary by industry") is a small animated drawing per kind of business (`scene.ts` picks one of 21 by label, then by
    the title's words, then by field: café, restaurant, meme coin and fintech among them; `TemplateScene.tsx` draws it in the field's
    colours; placeholders until the final art; reduced motion stills it). Pressing one opens guided questions
    in a dialog (business type, how it runs, size, location, then the template's own questions), a review step, and "Build my
    project", which starts the conversation as a template starter does, the answers riding on the first message (the model
    uses them; the rules path serves a template only from its exact title, and says so on the review step).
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
  A model picker sits at its left (2026-11-23, Kirill: Opus beside Sonnet, ordered by credit use, suggested and lower cost marked):
  Haiku, Sonnet, Opus and Fable, cheapest first, credit use as a four-step scale, Sonnet "Suggested" and Haiku "Lower cost"
  (`agent/ui/ModelPick.tsx`). It is front end only and says so: the engine keeps its own model until the backend takes the choice.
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
- `assistant_threads.project_id` (0068): a conversation opened from a project is about that project only.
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

## Job cards

Asked about its jobs, the Studio answers with cards, not a paragraph. `my_jobs` (a read in `modules/assistant/tools.ts`, so the agent and the
Dock both have it) returns the company's ongoing jobs, open, taken, delivered or disputed, from the work list's rules (`workList`, hand-on
offers left out): the ones it posted and the ones it holds, so another company's job never appears. Its `text` is for the model; its
`jobs` (`JobCard`, `core/agent/turns.ts`) ride on the turn's `tool` part and are kept with it. `ui/JobCards.tsx` draws each as a card in the
plan brick's own look: a countdown ring to the deadline (red in the last two days or when late, "!" once late), the price, and the state as
a level chip (Open 1, Taken 2, Delivered 3, Settled 4; a dispute holds at 3). The fold is a native `<details>`, so Enter, Space and
`aria-expanded` are the browser's, and opens to the scope, the move or who it waits on, the holder or poster, money held, the field, the
done checks, the project and a link to the job. Cards rise in turn (`arrive`, `--delay`), and `prefers-reduced-motion` removes the rise.
`job_status` stays text; one job by code is not a list.

## Projects in the sidebar, and a conversation about one

Under the latest conversations the sidebar lists **Projects**: the company's ongoing ones (`ongoingProjects`: a project it posted with a job
open, taken, delivered or disputed; another company's are never read) and, under "You are working on", the jobs it holds (`workList`, held by
it). Each project is a collapsible group (a tinted initial tile, the title, the live job count at the right, a chevron; open or closed is
remembered per project in `localStorage`): a dot meter of done, moving and open jobs ("3/5 moving"), a due chip ("in 4d", amber within two
days, red when late) and, opened, its live jobs as sub-rows (state dot, title, due chip) that open the project's conversation. Each list
header ("Projects", "You are working on") has a filter box and a sort that cycles nearest due, value, name; ArrowRight and ArrowLeft open
and close a group, which carries `aria-expanded`. The current scope is a soft filled pill; `prefers-reduced-motion` removes the lifts.
Clicking one fires a short emoji burst from the row (`canvas-confetti` `shapeFromText`, a themed set for projects and another for held
jobs, mixed with brand-colour particles; lazy-imported, `disableForReducedMotion`, debounced, never on load) and opens `agent.openProject`: the person's latest conversation for that project, or a new one with `project_id` set. The act
locks the project row and refuses another company's.

**Scope.** A scoped conversation has two tools and no others (`studio_project`, `projects_repriceJobs`); every other tool, read or write,
is refused in it, and these two are refused anywhere else. The project is the thread's, never the model's: `callTool` overwrites any
`projectId` the model gives. The system prompt names the project and says to answer about it alone. With no model the floor does the same
(`projectFloor`): a price change is drawn as one card, anything else is answered from the project.

**Bulk price change.** `projects.repriceJobs` (commit tier) takes `projectId` and a whole `percent` (-90 to 500, not 0). New price =
`price x (100 + percent) / 100` in integer minor units, rounded half up (100, 200, 300 at 10% become 110, 220, 330; 105 becomes 116; a result
of 0 or above the price cap leaves that job). It locks the project and then its jobs (`FOR UPDATE`, in id order), and changes only a job still
`open` with no holder and no hold paid in or instructed, each with a `job.edited` event, so the money listener re-prices an unpaid hold as
`jobs.edit` does. A job anybody has picked up, finished or closed is never changed: it is named in the reply and on the card. If no job can
change the act refuses. The member sees one card for the batch (each job from and to, each job that stays and why) and confirms once.

`studio_plan` takes optional `seqs`; asked for one or a few rows (or a plan of three or fewer), its result carries `PlanCard`s and the thread draws
them with the canvas's own brick (`ui/BrickParts.tsx`, shared with `PlanCanvas`), folded to scope, done checks, phase, kind of work,
currency and what each waits on and unlocks. `job_status` also carries the job's card for its two parties. When cards are drawn the
model says one short lead line and does not list their fields again.

After a change that went through (`studio_editRows`; `jobs_edit` and `projects_repriceJobs` once confirmed) the server adds the cards of exactly the
rows or jobs it changed, from what is stored now (`agent/cards.ts`), whatever the model wrote; a refused or empty change adds none. `editRows`
also sets `typeCode`; criteria are changed by sending the whole list, which covers add, remove, reorder and insert. `studio_savePlan` reports
no changed rows, so it draws no cards.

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
- **Dictation** (browser Web Speech API, no server): a mic beside Send fills the box live with interim words appended to what was typed; it never sends, stops on click, Esc, send, window blur and unmount, and is hidden where the browser has no `SpeechRecognition`.
  Where the browser has none, or its speech service fails (Brave, Arc, Firefox: `network`, `service-not-allowed`), and `STT_BASE_URL` + `STT_API_KEY` are set, the mic records with `MediaRecorder` (two minutes at most), cuts a phrase at each pause (600 ms of quiet after a second of speech, or at 12 s; silent phrases are not sent), and posts each phrase, a self-contained file, as it closes to `POST /api/studio/dictate` → act `agent.transcribe` (signed in, audio/* up to 10 MB, 120 an hour a person, free for now) → `core/ports/stt.ts`, any OpenAI-compatible `/audio/transcriptions`. The clip is sent on and dropped, never stored or logged; the words land in the box in order as each phrase comes back (a "…" shows while any are out; a provider 429 is retried once after 4 s, then "Busy — try again in a minute"), and are never sent. Unset, the mic behaves as above.

- The conversations column is resizable like the plan: drag its right edge or use the arrow keys (240-420px, default 300, kept per browser with the fold state); headers never wrap and the sort label drops to its icon below 260px.

## Editing a posted job by saying it (2026-10-31)

- `jobs_edit` draws a rich card: the job's card, then each changed field as before → after (title, description, field, kind of work, price, deadline, done-when, payment terms, seen by). The before values are read from the row when the card is drawn (`edit-card.ts`), never from the model. Confirm reads "Update the live job", cancel "Keep as is"; the server-drawn updated job card follows the Confirm (`cards.ts`). The act still re-checks open and no holder inside its locked write.
- A job somebody holds (or that is not open) is refused when the card would be drawn, and by the act: "Someone is working on this job, so it can't be changed." Nothing is written.
- The tool lists every `EditInput` field, says prices are minor units, and tells the model to read the job first (`my_jobs`/`job_status`) for its id; the system prompt says never to claim a change before the member confirms.
- After a successful `studio_editRows`, the server draws a `studio_postPlan` card ("Post this job now") for the changed rows that are complete enough to post (priced, a done-when, a title), from the member's last words as intent. It never posts by itself.

## Brief before a cut (2026-10-31)

- For a new objective (no plan in the conversation, no trade picked) the model may first call `ask_member`: 1-3 questions, each with 2-4 options (question cut to 120 characters, option to 40), a read tool in the turn's one credit. The server clamps it (`askOf`); a call with no usable question draws nothing and says so to the model.
- It is drawn as an `ask` part under the thread: one click per question, the answers go as one message once all are chosen, and "Skip — just break it into jobs" sends at once. Text only. The next steps chips are not drawn beside it. A question may carry `multi` (features, platforms: answers not exclusive): its options toggle, several may be picked, and "Send answers" (enabled once every question has an answer) sends one message, multi picks joined by ", ". Each question ends with its own "Other" box: what is typed there is that question's answer (one-answer questions: it replaces the pick), sent with the rest.
- The prompt tells the model to stop after asking, then call `studio_decompose` with the objective rewritten to include the answers, to ask follow-up rounds for as long as an answer still changes the jobs, with no cap (1 to 3 new questions each, only about the branches the picked answers opened, options fitted to those picks, never a repeat; every round can be skipped; client 2026-11-04, uncapped 2026-11-05), and not to ask when the member said to skip or gave enough detail. The decompose card is unchanged apart from §Studio polish; project and job conversations, templates and the no-model floor do not use it.

- While a turn is working and no text is streaming (before the first part and between cards), the thread shows the Pantara mark looping beside a word that changes every 2.4s, with the seconds elapsed (the server's status line when there is one); announced once as "Working…"; under reduced motion one still word.

## Reply chips (2026-10-31)

- When Studio asks the member for a missing value it may also call `suggest_replies` (free, read-only, in every kind of conversation): 2-4 distinct replies of up to 80 characters, written as the member would send them. The server clamps them (`repliesOf`); fewer than two usable draws nothing. Drawn as a `replies` part, text only.
- For a plan row's price the model passes `planId` and `seq`. The server then drops any chip with a number the model wrote and adds "Set job N to £X (what settled <field> work pays)" from the plan's own estimate (`planById`); a thin row gets no price chip. A posted row gets it only while its job is open with no holder (`editBlock`).
- On screen they sit above the box under "Pick and edit", only while that turn is the latest. Picking one fills the box, focuses it with the cursor at the end, and sends nothing; what the member sends is their own message, so the intent check holds. Next-step chips still send at once, and are not drawn beside reply chips.
- Picks that contradict each other (React and Angular as the one framework) are not cut: by the prompt alone (no server parser) Studio says which conflict and why, offers one reply per option via `suggest_replies`, and calls no `studio_decompose` that turn. Single-choice questions are radios; `multi` is only for options that can combine. A model reply carrying a price is dropped always; only the server chip has one.

## Board in the chat (2026-11-02)

- `boardOf(plan, hues, types)` (`studio/board.ts`) works out totals, cost, priced and unpriced rows, phase counts, posted and ready counts, and each brick with what it waits on and unlocks. The canvas and the thread both use it, so the numbers match.
- `show_board` (free, read-only, where `studio_plan` is) takes `planId`, `sections` (`summary`, `phases`, `unpriced`, `bricks`) and optional `seqs`; it refuses another company's plan and unknown sections. It draws a `board` part from the same section components as the canvas (`ui/board/*`). Bricks are closed until opened, the first 5 show with "Show all N", each section has "Open on the board" (scrolls to and flashes the canvas).
- The prompt sends "show me the bricks/plan/jobs" to `["bricks"]`, totals to `["summary"]`, unpriced to `["unpriced","bricks"]` with those seqs, phases to `["phases"]`, then one short line; prices, totals, fields and dependencies are never written in text.
- After a change to a plan (edit, cut, tailor, post) a compact strip ("8 jobs · £3,820 · 4 unpriced · 0 posted") is drawn by the server under the turn.
- Undo: a successful `studio_editRows` of unposted rows keeps their old values (read in the act's locked read) in a proposal that runs `studio_editRows` back at the plan's `at` after the edit; Confirm is the normal path, so a plan changed since is refused as stale and nothing is written. It lasts until the member's next message (which passes pending proposals over) or 30 minutes. Edits that took rows out, posted rows and live jobs have no Undo.
- The "Post this job now" card shows the rows about to go live as bricks.

## Sidebar (2026-11-02, client: "like Claude's")

A tinted column, no cards (`Sidebar.tsx`, restyled 2026-11-05): **New conversation** (`/studio?new=1`) as its one main button, an always-open **Search** box, then **Projects** (the `/projects` page) and **New project** (`/projects#make`, client 2026-11-02: "new conversation or new project") as two small buttons on top; folded, a strip keeps New conversation, the list and Projects; then
groups that fold, in this order: **Pinned** (pinned projects, held jobs and conversations, latest pin first; a pinned row shows only here),
**Projects** (every project the company owns, `studioProjects`: live ones first by due date, then those with no job yet or all done, newest first; live jobs counted), **You are working on** (held jobs, by due date), **Conversations** (latest said in first, under Today, Yesterday, Previous 7 days and Older in the member's timezone; 20 in view, then
"View all"), **Earlier plans** (starts closed). Open/closed is a cookie (`SECTION_COOKIE`) the server reads, so nothing flashes. Rows are one
line; a conversation's date is in its tooltip, Draft/Posted as a pill at the right (a held job's state too), the open row a white card, and its ⋯ menu (on hover, always on touch; arrow keys, Esc) holds Rename (in place, Enter keeps, Esc or leaving drops; `agent.renameThread`, owner only, 1-120 characters), Pin or Unpin, and Delete. Pins: `agent.pin`, `studio_pins`, per person and company, never an
agent tool; the pin shows on hover (always on touch), on conversation rows too, beside the ⋯.

**Search** is one box for everything (`searchStudio`): the person's own Studio conversations (title or any turn), and the company's
projects (title or code), jobs it posted or holds (title or code) and plans (objective); `ILIKE` with `%`, `_`, `\\` escaped, at least 2
characters, `agent.search` rate gate. Results replace the groups while typed: a project opens its home, a held job its conversation, a
posted job its project's home (or `/jobs/<code>` outside a project), a plan its board.

**Project home** (`/studio?project=<id>`, `ProjectHome.tsx`): Back and "Projects / name"; a ring of the share closed, the name, code and due chip, a pin and a link to the project
page; Open, In hand, Closed and Worth tiles; one-press questions that fill the box (how it is moving, what is late, what is left to pay); its live jobs as a path whose stones ask where each stands; a box whose first message starts a new conversation inside the project (`agent.openProject` with `fresh`); the project's
conversations with the one last talked in first behind "Carry on" (`projectThreads`); the project's board on the canvas (the plans with
`studio_plans.project_id`, `projectPlanIds`; no inline edit there until a conversation exists). A project's conversation shows that board
too, and its banner's name leads back to the home. A sidebar project opens its home; `openProject` without `fresh` (a held job's too)
picks the conversation last talked in, not the newest made.

**An empty conversation about one thing** says what it is about: a held job's names the job ("A job you are working on") with
questions about it (where it stands, what is due, what the poster asked); a project's names the project (how it is moving, what is
close to due, what is still to be paid). The build starters show only in a conversation about nothing yet.

**Coming back.** Where the Studio was is a cookie (`LAST_COOKIE`, `c:<conversation>` or `p:<project>`, 30 days); `/studio` with nothing
named (the rail, another page's link, Back to it) redirects there if it is still the person's and something has been said in it (`spokenThread`); opening a job's or project's empty conversation does not replace it. The pink banner over a job's or project's conversation ("Chat about your job", "Close job chat") shows once something is said; an empty one names the job in its heading. Folds are kept in `studio.groups`. New conversation, Leave project/job and the
home page's "Describe what you need" go to `/studio?new=1`, which forgets it.

## Charts (2026-11-03, client: "interactive charts and SVGs")

- `show_chart` (free, read-only, beside `show_board`; not in a job's conversation) draws a `chart` part from stored rows (`agent/charts.ts`),
  never from the model's words. `plan_cost` (needs `planId`): what each job pays, in the plan's order, on one currency's axis (the one most
  rows are in; others are named under the chart), unpriced rows as a dashed "No price". `prices`: the middle half and median of what
  settled work paid per field over the last year (`prices.stats`, the viewer's visibility, so a room or direct job is never in a range),
  with a job's own price marked when `planId` and `seq` are sent, or `fields` to compare; a field under three settled jobs says "too few".
- `ChartPart`: one series in the brand hue (`--color-brand-hi`, checked with the dataviz validator), thin bars with rounded data ends, a
  tooltip on hover and focus, the other marks dimmed while one is read, a legend for the range chart, "Show as table" on both. On the
  conversation whose plan the canvas shows, a bar opens its job on the board.
- The prompt sends "chart/graph what each job pays" to `plan_cost` and "what does work like this cost / is this price fair" to `prices`,
  then one short line; no figure in text.

## Inline edit, retry, what's next, search (2026-11-02)

- **Inline edit.** A brick's price (a click on it) or title (its ✎; a click on the title still opens the brick) turns into an input, in the chat board and the canvas alike (`BrickHead`): Enter saves, Esc cancels, blur leaves it. The save is `editBrick` (`agent/brick-edit.ts`): the existing `studio.editRows` at the brick's `at`, so a stale plan, a posted row or a bad figure is the act's own refusal, shown under the field; no model, no credits. A save keeps a turn in the thread (the changed brick, the summary strip, and the same Undo a model edit leaves, from `undoFor` in `cards.ts`) and the board in the thread redraws from the fresh board. Rows have no deadline; their time in weeks is editable (below). **What done means** (2026-11-02, client): the ✎ Edit beside a brick's checks opens them as text, one check a line (bullets and blank lines dropped, at least one kept), ⌘/Ctrl+Enter saves through the same `editBrick` (`field: "criteria"`), Esc cancels; unposted rows only (`DoneChecks`, `CriteriaEdit`). **Every other field** (2026-11-05, client): each value is changed where it is shown (`PropEdit`). On an unposted brick the head's field, "after N / can start now" and "≈ N wk" are chips; one opens a small panel for just that value (a field list; the jobs it starts after; quick weeks 1 to 8, the Studio's guess dashed, or any figure), outside the `<summary>` so it never folds the brick. In the open brick the phase bar is its own picker (a step clicked is the phase) and the scope has the same ✎ Edit as what done means. Each save is the same `editBrick` (`field: "details"`, only the changed key). The time is the member's own weeks on the row (`PlanRow.weeks`, 0.5 to 104; empty keeps the Studio's guess); the brick then shows it without "(rough)", and both the plan's estimate and the board's end-to-end time run their chain through it. Moving a row to another field drops its job type, as editRows already does; a wait that makes a loop is refused. The chat can set it too (`studio_editRows` `weeks`).
- **Found, scale or both** (2026-11-03, client: "a choice up front"). A new Studio conversation opens with three choices above the box (`GoalPick`): Found a business, Scale one, Both. Picking is optional and a second press clears it; the pick goes with the first message (`agent.say` `goal`, kept on `assistant_threads.goal`, migration 0070) and a later turn never changes it. The prompt gets one line for it (`GOAL_LINE` in `loop.ts`): found starts from the ground and leaves growth out, scale assumes the product and company exist and plans growth without re-doing set-up, both puts the ground work first and the growth jobs after the launch they build on. A project or job conversation ignores it. The thread shows the pick as a tag at its top (`GoalTag`).
- **Order** (2026-11-03, client: "the member can change the suggested order"). On an unposted plan each brick has a grip and earlier/later arrows (`MoveGrip`, `MoveBricks`), on the canvas and on a thread board that shows the whole plan. A move saves at once through `editBrick` (`field: "order"`) → `studio.editRows` with `order`: every row once, first to last, numbers kept (they are how the chat and "Waits on" name a row). A row placed above one it waits on is refused with the fix ("Move row 1 up first, or take it out of row 2's Waits on"), so the order stays the order things happen; the brick goes back and the reason shows under the list. No model, no credits; it leaves a turn with Undo (the old order). The model can send `order` too ("put the design first").
- **Retry / Edit.** Only on the newest finished question and answer, hidden while a turn runs (`latestPair`). Retry sends the same words as a new turn and shows the turn price; Edit puts the words in the box, cursor at the end.
- **What's next.** After a turn that touched a plan and drew no card to decide, the server reads the board (`whatsNext`, never the model): unpriced rows, else rows ready to post, else the job a blocked one waits on. One card; its button sends the same sentence the chip would, or opens the job on the board.
- **Search.** One box for everything; see §Sidebar.

- **Composer and replies.** The box has a calm 1px line that firms in use (2026-11-22, Kirill: the flowing gradient ring and the Send button's glow read as AI styling); Send is a small persimmon square whose arrow slides on hover; the Studio draws no footer rule at its foot; no credits line under the box (2026-11-02, client: the rail's credits peek carries the breakdown; a reason shows there only when the member may not send), a brand Send once there is text, and chips that read as buttons. A reply's first paragraph leads, amounts, job codes and dates are picked out, and more than 6 blocks fold behind "Show more" (`Prose` `lead`/`fold`). The prompt asks for the answer first, at most 5 sentences, and no visible reasoning.

## Deleting a conversation (2026-11-02)

- Delete in a conversation's ⋯ menu opens an inline confirm in the row ("Delete this conversation? This can't be undone. Posted work stays."), Delete or Cancel; no dialog. Deleting the open conversation goes to `/studio?new=1`.
- `agent.deleteThread` (owner only, Studio surface, the thread locked): `core/agent/forget.ts` deletes its pin, turns, cards and the thread. Plans, jobs and projects made from it stay: they are the company's records.
- Closing an account (`accounts.delete`) runs the same removal on all of the person's conversations, Studio and panel, and the report lists "assistant conversations".

## Studio polish (2026-11-04, client call)

- **Back to the Studio**: `/projects` and a project's page lead with "← Studio" (`/studio` returns to where the Studio was); the project home has Back.
- **Projects pages**: a project's page opens on a panel with its ring of the share closed and Ready, Waiting, In hand and Closed pills; steps are numbered badges and each job row carries its field's colour and lifts on hover; the side cards and steps arrive in turn; every card on `/projects` shows its ring (`ProgressRing`, shared with the project home).
- **Working**: the mark is 24px and breathes small to big while its tiles bloom in turn, with the word above the seconds; a cut being made shows it inside its card.
- **Break this into jobs**: the card repeats no description and no credits line (the rail's peek carries them; client 2026-11-04), its bricks stack in, and its button reads "Break it down".
- **A cut that does not finish** (the model's answer cut off or unreadable) is an engine error, worded "Breaking this down did not finish… no credits were used", never the "does not match any kind of work" refusal, which stays for a cut the model itself declines (2026-11-05).
- **The cut explains itself**: a model cut returns `why` (why this many jobs: what one fewer would merge, one more would split) and `assumed` (what it took as given when the objective said too little, and what to tell it); both follow "Cut into N jobs" in the thread, and both are kept on the plan (`studio_plans.why`, `.assumed`, migration 0071) and shown under the board's summary as "Why N jobs" (2026-11-05); a change that adds or drops rows clears them, since they no longer describe the plan. Templates and the no-model floor return neither.
- **Rough time**: every brick shows "≈ N wk": settled work's median for its kind where it is a day or more, else its phase's default (ground 2, build 3, verify 1, ship 1) marked rough; with no settled total, the plan's Time is the longest chain of those, "rough, end to end" (`studio/board.ts`).
- **Insights** on the canvas (`PlanInsights`): the plan's jobs as Legal and licences (Legal and Compliance fields), Your team can do (fields the company has delivered in) and Needs a supplier, each with its rough time, linking to the brick. Worked out from the rows; no model, no credits.
- **Motion**: brief options rise in turn and a pick pops its tick; the credits ring counts down and shows "−N" when credits are spent; the empty Studio's choices and starters arrive in turn and lift on hover; each Studio reply carries the mark, shown once it writes. The questions show "N of M answered" and Send answers pops when all are; the project home's tiles ask the Studio about their jobs; chips are 44px tall on touch screens. Only the working mark loops; travel only, nothing hidden at rest, none under reduced motion.

## Projects, deals and one AI (2026-11-07, client call P14, P16, P17)

- **Project page = workspace** (`projects/ui/Workspace.tsx`): "Done by Pantara" (bricks with `ai.by = "ai"`, each with its work's state and link when L4's `ai.work` is present) apart from "Going to the market" (each brick with its status, the card it will be on /market, and "Change before posting" on an unposted brick, which runs `studio.editRows`). A new project's form has the objective with a voice button, "Existing business?" with context, reference links and collaborators of the same company (design/06 §8).
- **Deals to bricks** (`studio.planFromDeals`, tier draft, `studio/acts/deals.ts`): the prompt (`DEALS_LINE`) has the model ask once "One block or separate bricks?" and the fee per brick through `ask_member`, then save a plan: one brick per deal at the fee the creator typed, or one block (fee given, else the sum). No model call, no credits, nothing posted; a missing fee stays empty and is asked for; posting is the usual `studio.postPlan` card. A plan from deals has `path = "deals"`.
- **One AI** (`agent/network-tools.ts`): the Studio already carried every Assistant read (`screen_help` for a page, `search`, `company`, prices). Added `my_network` (the member's reach, to its plan's depth, matched on a company's trade, description and name) and `draft_message` (checks the recipient, hands back text the member sends themselves; it needs the member's quoted `intent`, never sends: `messages.send` stays a commit act, not a tool).


## Decomposition map, insights, Market / Pantara AI, capital look (2026-11-07, client call, lane L5)
- A cut running draws the method, not the plan: the goal splits into six field-coloured jobs that fly out and link (`board/CutMap`); it loops only while the act runs, with the thinking Mark and one rotating line saying the step. Before Confirm it plays once.
- The plan's own map (`board/DecompMap`, layout in `board/graph.ts`): columns by the longest chain each job waits on, a column ordered by the average row of what it waits on; a missing seq or a loop counts nothing. Hover or focus lights the job's whole chain; nodes are keyboard stops (links to `#job-N` on the canvas); the SVG keeps its size and scrolls in its own box at 375px. Under it at most three readings, from the rows only (where it splits, where it merges, the longest chain). The canvas offers Open project when the plan has one; the thread's snapshot offers the board to post from, since no act makes a project from an unposted plan (a post of more than one row makes one).
- Insights (`board/PlanInsights`): with `premium`, the suggested price per job (`PlanCard.suggested`, "typical from N settled jobs"), time saved where Pantara AI can do a job (labelled estimate), the stored market and wire signals, and Why this order folded; `premium === false` shows the locked teaser with what Premium adds.
- A job Pantara AI can do carries the marker and a Market / Pantara AI switch on its brick (`board/AiSwitch` → `setByAction` → `studio.setBy`), then the run button and the work's state and link.
- A capital job is gold whatever its field, with a sheen twice on arrival; locked, its edge is dashed, it says locked in its head and the act's reason in its body. Every motion is transform, opacity or a stroke draw, and none of it plays under reduced motion.

## Path A / B, capital and Insights data (2026-11-07, client call P8, P11–P13)

- **Contract** (`core/agent/turns.ts`): `PlanCard.ai` `{ can, what, by, aiHours, marketWeeks, work }`, `PlanCard.capital` `{ kind, locked, why }`, `PlanCard.suggested` `{ price, currency, n } | null`; `BoardData.premium`, `BoardData.insights[]` `{ label, detail, href, kind: price | market | wire | time | order }`. All optional.
- **Where they come from** (`studio/board.ts` `rowMarks`, `studio/insights.ts` `boardExtras`): `ai` from the stored row (design/19 §AI and capital rows), its `marketWeeks` settled work's median when there is one, else the model's estimate; `capital.locked` unless the company passed the investor check; `suggested` the row's settled p50 from the plan's estimate, null when thin. `boardFor` (agent/cards.ts) reads the extras; a caller of `boardOf` without them gets no lock lifted and no insights.
- **Insights** are built from stored rows only: the typical price per priced row (≥ 3 settled jobs), up to three open Market jobs of other companies in the plan's fields (the market query, so visibility is SQL's), up to three Wire posts in those fields from active companies, time saved per AI row (estimate), and why the order (the plan's `why`, then what each row waits on). Only for Premium, read as the company's plan being paid (`monthly_minor > 0`): no plan has an Insights feature flag; without it `premium: false` and no insights.
- **Web search**: with `ENGINE_WEB_SEARCH` the Studio's conversation searches (working line "Searching the web", then "searched the web (N sources)" with the cited pages as sources), and before a cut for a business in a real place it searches the market facts and passes them to the cut (design/19).
