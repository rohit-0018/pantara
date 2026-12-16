# 29 · The Studio as a conversation: every act a tool

2026-10-27. Asked by Rohit: the Studio becomes a chat screen, the way ChatGPT, Claude and Higgsfield are. The member talks, things get
built step by step in the same window, with typeahead and suggestions in the chat, and nothing limits what they can brainstorm or which
bricks they put together. Every action on Pantara becomes a tool the agent can call, each with a stated intent. This file lays out
the work. It changes design/09 (the model only reads) and design/11 (the Studio desk). Each phase logs its changes in DEVIATIONS when it lands.

## What is there today (main, 46d596ea)

- **The Studio** (`/studio`, `modules/studio`): a sentence box. `studio.decompose` cuts the sentence into a plan of priced rows
  (`studio_plans`); `/studio/[id]` is the board, redesigned 2026-11-15 (owner: too long, cluttered, repetitive): a compact hero (PlanHead, the plan's title edited in place via `form="plan-form"`), "Why these jobs?" under it, a sticky rail (PlanRail: total against budget, jobs ready to post, "Review and post", Pantara AI count, way back to the conversation) and four tabs (`?tab=`): **Jobs** (TailorPlan fold, then one closed row per job in PlanBoard/JobShell with the price on the row; Merge and Add as small buttons; one floating save bar, shown only once something is edited), **Map** (the three ways to cut it as one segmented choice, CutShapes, above the drag-and-drop ProjectMap, which replaces the static "plan, drawn"), **Insights** (House as folds, "How it was cut"; a job's typical price is on its row, the "price for every job" table is gone), **Post** (PlanPost with select all/none, KeepTrade).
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
  - **The ideas turn on an ellipse** (Rohit's carousel, client call 2026-11-13; back on 2026-11-23 at the user's ask): up to nine
    ideas ride an ellipse, the front one large and readable, turning every 2.8s on its own (`Openings` in StudioChat, `openings.css`).
    Kirill's 2026-11-22 notes are on it: more ideas and a quicker turn than Rohit's seven at 3.4s, no outline round the ellipse, and the
    front tile's arrow moves on hover (the tile never does). The pointer, focus or typing hold it; arrows and dots step it; reduced motion
    shows the front tile still. Carry on stays pinned above. Rohit's Templates button sits above the message box again
    (`agent/ui/TemplateCards.tsx`, the 19 starter templates from `agent/starters.ts`); the shelf below holds the other platform templates,
    so no template shows twice.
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
- **Canvas is a summary now (2026-11-14, client call 2026-11-13: "this should be a summary ... one button, open project")** and supersedes the brick
  detail described below: the pinned head (state, cost and how much is priced, jobs, time, phases; "Price the rest" goes to the board), the plan's jobs as a
  short list (a hue dot, number, title, price), and one action: "Open project" (`/projects/<code>`) when the plan has a project, else "Review and post"
  (its board), with a quiet "Edit on the board" beside "Open project". No insights or map there; a job's name (pencil) and price (press it, Enter saves,
  Esc leaves it) are edited in place, as the 7 Nov call liked ("we do have edit buttons, which is good"); the rest on the board or said in
  the conversation. The sidebar's Insights went to the board's `#plan-insights`; since Kirill's review (2026-11-22) the sidebar names House's
  two pages instead, Business Analytics (`/studio/analytics`, with the open project) and SEO & GEO, as plain rows with a flat House tag
  (no animated House card), and a plan's insights stay on its board.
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
  **Model picker** (2026-11-16/17; drawn as Kirill asked on 2026-11-23: Opus beside Sonnet, ordered by credit use, suggested and lower
  cost marked): a pill at the composer's left, where the reason sits when the member may not act, naming the picked model with its
  credit use as a scale (`agent/ui/ModelPick.tsx`). It opens a menu above the box (below it near the top of the screen) listing
  `ENGINE_MODEL_CHOICES` cheapest first, each with its friendly name, what it is for, the scale and its weight ("2× credits"); the list's
  first, which a turn uses when nothing is picked, is "Most efficient", and a cheaper one "Most cost effective". The pick is kept in a cookie the turn
  route reads and checks against the list, so it reaches the engine, and the turn, retry and attachment costs shown are weighed by it.
  Unset, or a single model, there is no picker. A company whose own model key has a default model (every saved key has one) has no
  picker: its calls run on that model (design/09). The 2026-11-23 preview of it (four fixed names, "a preview" in its menu) is gone now
  that the pick reaches the engine.
  **Recommended model and Best quality** (client 2026-12-02: "it should give recommended model… for design bricks for high quality that
  should be the default… quality gates inside the chat box just like model selector"): one map from a piece's form to its recommended
  model, taken from the list only (`recommend` in `core/engine/model-pick.ts`): website and design (logo) Opus, else Fable, else Sonnet,
  else none; code Sonnet, Opus, Fable, else the list's first; document and plan the list's first. A Pantara AI piece is made with the
  picked model (it used the server's own before), and with **Best quality** on, a website or design with its recommended model whatever
  the chat uses (`pieceModel` in `core/engine/models.ts`, chosen at the quote and kept on `studio_ai_works.model`, migration 0124; a
  change to the piece uses the same model). Its price is weighed by that model as a turn is. The quote card (the chat's card, the plan
  row's Ask Pantara AI, the project's run list) says "Recommended: <model>. <why> · N credits more/fewer than <picked>" and what makes
  it. Best quality is a switch beside the picker, on by default, kept in the `pantara_quality` cookie; hidden, and no model chosen or
  weighed, while the company's own key pays or with fewer than two models listed.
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

**Reworked 2026-11-28** (owner: "the suggestions are completely broken"). "create a plan for this" under an SEO answer was offered "Draft a
job" and "Post a job". Every word, "a" and "for" too, was matched against the actions, and a pick put "Draft a job: " in place of the
sentence. Now it completes what is written and never takes it over (`agent/suggest.ts`):
- **`/`** is the command menu: every action this actor may take, each with its own icon and a line saying what it does, narrowed by the
  words after the slash.
- **A message just begun** (three words at most) is offered the actions its words all start ("post" → Post a job).
- **A sentence under way** is offered only what completes it:
  - a trade whose title holds the phrase;
  - an earlier ask of the member's that starts the same way, never one the words only fall inside;
  - under an answer, words that ask for work and point back ("create a plan for this", "turn that into jobs") get **Turn the answer
    above into a plan of priced jobs**.
- Small words never match anything. An empty box offers nothing.
- The menu: an icon per kind, the matched words in bold, the action's line or the thing's detail, and "↑↓ to choose · Tab to fill · Esc
  to close".
- Tested in `agent/__tests__/suggest.test.ts` and `tests/journeys/studio-suggest.spec.ts`.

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

Since 2026-11-10 the catalogue also holds `feed.post` (`feed_post`, commit): the Studio drafts a Wire post and the member confirms the
card, as the 7 Nov call asked (the Studio does everything in the ecosystem, not only decomposition).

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

**The plan's money in `studio_plan` (client chat 2026-12-07).** Asked what to charge per document, the profit per order and how many orders
earn the cost back, the Studio said it had "no figure for Pantara's fee" and gave £1,782 by adding every row's price, Pantara AI's too
(an AI row keeps the market's estimate as `price`, `studio/acts/plan.ts`), where the plan's market work came to less. Now every row
Pantara AI makes carries `paidIn: "credits"`, every other priced non-capital row carries its `fee` (`takeRate`, per job), and the result
carries `money`: `all` (every market job, posted or not) and `toPost` (the unposted ones, the same figure as Insights' "posting now"), each
per currency as work, fee, youPay and jobs, with `unpriced`, `aiRows` and `feeRule` (`studio/insights.ts` `planMoney`, the board's rows
and fee). `FEE_LINE` (`core/engine/converse.ts`) is in every turn: the rule in words, built from `TAKE_RATE` (`core/money.ts`
`TAKE_RATE_RULE`) so it cannot drift from the fee charged; never say the fee is unknown; never add row prices; for a sum the member asks
for (what to charge, profit, break-even) read `studio_plan`, use its money and the member's own figures, show the sum in a line, ask only
for a figure only they know. The "never write totals in text" rule keeps that one exception. After review (PR #56): **credits** are exactly the board's `madeByAi` rows
(`paidInCredits`), so the Studio never quotes a total the board and budget do not show. Since Checklist 28 a preview's build is money
everywhere, the board included, as postPlan posts it to the market beside its piece; the sum is `studio/money.ts` (design/08 "One total"). **USDC**: no fee on top only for a job held in Pantara's
escrow, the default (`noFeeOnTop`; the escrow keeps the plan's `fee_bps` from the worker, `money/events.ts`); a posted job paid outside
(`hold: "none"`) is invoiced the fee (`money/acts/owed.ts`), and an unposted USDC row carries `feeIfPaidOutside`. **Posted rows** are read
at their job's current price, currency and hold (`studio/queries.ts` `postedJobs`; `jobs_edit` and `projects_repriceJobs` never write back
to the row; the row says `postedPrice`); a job withdrawn, expired, handed back (`ENDED_JOB`, shared with Analytics) or not found leaves the
totals and the row says `job: "ended: …"`; a stray id never reaches the uuid column. A price of 0 is unpriced; `unpriced` is `{ all,
toPost }` (toPost is the board's count). A posted raise never reads as repriced. A job conversation, which has no `studio_plan`, gets
`TAKE_RATE_RULE` alone; every turn also reads `RAISE_FEE_LINE` (a raise's flat fee, from `jobs/raise-fee.ts`). Tests:
`studio/__tests__/insights.test.ts`, `agent/__tests__/after-cut.test.ts`.

**Profit and break-even** (client chat 2026-12-07): `money_breakEven` (agent/catalogue.ts, a read tool) works out margin per sale, sales
to earn back the one-off cost, and with sales a month the profit a month and whole months to break even, from the member's price, unit
cost and running cost (`core/breakeven.ts`, exact in minor units). Given a plan, its one-off cost is the plan's `money.all` youPay in the
currency, so Pantara's fee is in it. FEE_LINE sends every profit, margin, payback or break-even question to it; when a sale loses money or
the running cost is not covered it says so in words. After review (PR #58): with sales a month the sales figure is the sales those months
hold, so it agrees with the months; without, it gives the sales for the one-off cost and, apart, the sales a month for the running cost; a
fraction of a sale a month is kept; a unit cost not given is said as not given, never a 100% margin; a plan with no cost in the currency, or
an id that is no plan, is said, never read as costing nothing; a plan's unpriced jobs are named as left out. After review (PR #58): with sales a month, the sales figure is every sale until the month the cost is
earned back, so the sales and the months agree; without one, the sales for the one-off cost and, apart, the sales a month that cover the
running cost. A fraction of a sale a month is kept. A unit cost not given is said as not given (no 100% margin). A plan id that is no plan,
or a plan with no cost in the currency asked, is refused in words, never read as costing nothing; the plan's unpriced jobs are named. Tests: `core/__tests__/breakeven.test.ts`, `agent/__tests__/after-cut.test.ts`.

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
- The tool lists every `EditInput` field, says prices are as written (250 is 250.00, converted to minor units by the server, as `jobs_post`; QA 2026-12-14 #52), and tells the model to read the job first (`my_jobs`/`job_status`) for its id; the system prompt says never to claim a change before the member confirms.
- `studio_project` says its jobs' and plan rows' prices as written (500.00), as `jobs_edit` takes them, so a price read back is never 100× out (QA 2026-12-14 #52).
- `jobs_post` and `jobs_edit` put a job that is getting an FCA authorisation, registration or permission under Compliance when the model filed it under Other work (work for a firm the FCA regulates stays where it is) (a solicitor is not moved: the word also names clients), so the licence check holds (`licensedField`, QA 2026-12-14 #52).
- After a successful `studio_editRows`, the server draws a `studio_postPlan` card ("Post this job now") for the changed rows that are complete enough to post (priced, a done-when, a title), from the member's last words as intent. It never posts by itself.

## Brief before a cut (2026-10-31)

- For a new objective (no plan in the conversation, no trade picked) the model may first call `ask_member`: the fewest questions that change the jobs, **no more than 5 for one goal, every round together and the server's own budget, research and contact questions included** (`QUESTION_CAP`, `askedSince` in `agent/brief.ts`; Checklist 27, which replaced "up to 10 a round", owner 2026-11-23). A later round gets only what the earlier ones left; with none left the call draws nothing and tells the model to cut with what is usual and list each assumption. "Skip — go with what is usual" stays on every round. Every assumption the cut made is listed under Why these jobs? with Change it: in the Studio it fills the composer, on the plan page it opens the plan's conversation with "About …:" in its box (`/studio?c=…&ask=`, which now fills an open conversation's box too). Each question comes with 2-6 options written for this goal (question up to 200 characters, option up to 80, shortened at a word; 2026-11-14), a read tool in the turn's one credit. The server clamps it (`askOf`) and tells the model what it shortened or left out; a call with no usable question draws nothing and says so to the model.
- It is drawn as an `ask` part under the thread: one click per question, the answers go as one message once all are chosen, and "Skip — just break it into jobs" sends at once. Text only. The next steps chips are not drawn beside it. A question may carry `multi` (features, platforms: answers not exclusive): its options toggle, several may be picked, and "Send answers" (enabled once one question has an answer; one left unanswered goes as skipped and the cut assumes it, 2026-11-14) sends one message, multi picks joined by ", ". Each question ends with its own "Other" box: what is typed there is that question's answer (one-answer questions: it replaces the pick), sent with the rest.
- Send answers sends only once every question in the round has its answer; pressed earlier it opens the first question still open (never a dead button) (client call 2026-11-26, 26:44: "I did two and it said send"); each question has "I don't know" and the round its skip link, so nobody is held. A one-answer pick moves to the next open question by itself.
- The prompt tells the model to ask what most changes the jobs for this kind of goal (2026-11-14: the cuisine, seats, premises and licence of a restaurant; the chain, purpose, supply and liquidity of a token; not a generic list) and to stop after asking, then call `studio_decompose` with the goal in the member's words and what they answered, nothing invented: the server hands the cut every question and answer itself (design/19 §What a cut rests on); one topic per question, every option answering it, nothing asked twice; a first round with no money question gets the server's own budget question in the company's currency (`withBudget`), unless the member already named a figure, to ask follow-up rounds for as long as an answer still changes the jobs, with no cap (1 to 3 new questions each, only about the branches the picked answers opened, options fitted to those picks, never a repeat; every round can be skipped; client 2026-11-04, uncapped 2026-11-05), and not to ask when the member said to skip or gave enough detail. The decompose card is unchanged apart from §Studio polish; project and job conversations, templates and the no-model floor do not use it.

- While a turn is working and no text is streaming (before the first part and between cards), the thread shows the Pantara mark looping beside a word that changes every 2.4s, with the seconds elapsed (the server's status line when there is one); announced once as "Working…"; under reduced motion one still word.

## Reply chips (2026-10-31)

- When Studio asks the member for a missing value it may also call `suggest_replies` (free, read-only, in every kind of conversation): the question and 2-4 distinct replies of up to 80 characters, written as the member would send them. The server clamps them (`repliesOf`); fewer than two usable draws nothing. Drawn as a `replies` part with its question `q`.
- For a plan row's price the model passes `planId` and `seq`. The server then drops any chip with a number the model wrote and adds "Set job N to £X (what settled <field> work pays)" from the plan's own estimate (`planById`); a thin row gets no price chip. A posted row gets it only while its job is open with no holder (`editBlock`).
- On screen they are the same panel as the questions (`asAsk` → `AskChips`, user 2026-11-26: one look for every choice), only while that turn is the latest: numbered options and a box to type their own, no "I don't know", and the composer keeps its focus. Send answers sends the picked or typed answer alone; it is the member's own message, so the intent check holds. Next-step chips still send at once, and are not drawn beside them.
- Picks that contradict each other (React and Angular as the one framework) are not cut: by the prompt alone (no server parser) Studio says which conflict and why, offers one reply per option via `suggest_replies`, and calls no `studio_decompose` that turn. Single-choice questions are radios; `multi` is only for options that can combine. A model reply with a figure is dropped when it is about a job or a price (a `planId`, or words such as job, price, set); a member's own figure such as a rent ceiling stays (2026-11-26).

## Answers like Claude's (2026-11-26)

- A reply is shown whole (no "Show more · N steps" fold) and as long as the ask needs (`BRIEF_LINE`, no word cap).
- A search or find request is answered in that turn with what was found, each result with its figures and source; at most one narrowing question comes after the results, never instead (`FIND_LINE`). A reply is never repeated; an ask repeated is done differently (`REPEAT_LINE`). A question or search after a cut is answered, not held for the plan (`AFTER_CUT`).
- A project's conversation has every read /studio has except `find_template`, each held to the project's own plans (`PROJECT_READS`).
- Replies render headings, `---` rules, `> [!NOTE]`/`[!WARNING]` callouts in their semantic colours, nested lists by indent, numbered lists that keep their start, code blocks with their language and a Copy button, bare and internal links (`Prose.tsx`); an image in markdown shows as its link, never an `<img>`. Every finished reply has Copy.
- The cut card has one loader, the flowchart `CutMap`, saying "Breaking it into jobs · N credits" while it runs (the second `MarkThinking` went); its Pantara AI notes fold under "Pantara AI notes · n"; the board shows two assumptions in view and the map only when the jobs are asked for.
- A cut sets every row Pantara AI makes whole to Pantara AI (`by: "ai"`); a preview-only row stays on the market; the loader says only "Breaking it into jobs" (user 2026-11-27).
- The project page's run card (user 2026-11-27: "run this project needs to be intuitive") says in one line what a run does, then two lanes side by side, "Pantara AI makes these" (starts now, paid in credits) and "To post on the Market" (people can take them once posted), each with a select-all box in its head (ticked, some, none) and its jobs as ticked tiles (field, price, the ticked total), each one can be left out, six in view; a job waiting on Pantara AI's work says "Waits for Pantara AI". The bar at its foot says what the press does ("Pantara AI makes 6 jobs · 8 go to the Market (£16,400)") beside "Review and run", which opens "Check and run": each Pantara AI job's credits and the total, what goes to the Market now and what once Pantara AI's work is done, then Run now or Back; nothing runs before Run now. Only plans cut from 2026-11-27 start with Pantara AI's rows on Pantara AI; older plans keep what they hold until the member switches a row. A row moved to the market by the member carries `byPicked`, kept through every save. The project's Studio opens on an intro card, and its suggestions read the plan: never "Break this project into jobs" once it has one.
- A finished Pantara AI piece writes one short turn into the conversation that holds its plan (`sayDone`, `studio/jobs.ts`).
- A new logo comes as three directions in one run: the first is the piece, the other two sit in `meta.concepts` under "Other directions · free to switch"; "Use this" is the free edit with `concept`, which saves the next version and keeps the one it left.

## Board in the chat (2026-11-02)

- `boardOf(plan, hues, types)` (`studio/board.ts`) works out totals, cost, priced and unpriced rows, phase counts, posted and ready counts, and each brick with what it waits on and unlocks. The canvas and the thread both use it, so the numbers match.
- `show_board` (free, read-only, where `studio_plan` is) takes `planId`, `sections` (`summary`, `phases`, `unpriced`, `bricks`) and optional `seqs`; it refuses another company's plan and unknown sections. It draws a `board` part from the same section components as the canvas (`ui/board/*`). Bricks are closed until opened, the first 5 show with "Show all N", each section has "Open on the board" (scrolls to and flashes the canvas).
- The prompt sends "show me the bricks/plan/jobs" to `["bricks"]`, totals to `["summary"]`, unpriced to `["unpriced","bricks"]` with those seqs, phases to `["phases"]`, then one short line; prices, totals, fields and dependencies are never written in text.
- After a change to a plan (edit, cut, tailor, post) a compact strip ("8 jobs · £3,820 · 4 unpriced · 0 posted") is drawn by the server under the turn.
- Undo: a successful `studio_editRows` of unposted rows keeps their old values (read in the act's locked read) in a proposal that runs `studio_editRows` back at the plan's `at` after the edit; Confirm is the normal path, so a plan changed since is refused as stale and nothing is written. It lasts until the member's next message (which passes pending proposals over) or 30 minutes. Edits that took rows out, posted rows and live jobs have no Undo.
- The "Post this job now" card shows the rows about to go live as bricks.

## Sidebar (2026-11-02, client: "like Claude's")

A tinted column, no cards (`Sidebar.tsx`, restyled 2026-11-05): **New conversation** (`/studio?new=1`) as its one main button, an always-open **Search** box, then **Projects** (the `/projects` page) and **New project** (`/projects#make`, client 2026-11-02: "new conversation or new project"; a full load, since a client navigation never sets `:target`, QA 2026-11-21) as two small buttons on top; folded, a strip keeps New conversation, the list and Projects; then
groups that fold, in this order: **Pinned** (pinned projects, held jobs and conversations, latest pin first; a pinned row shows only here),
**Projects** (every project the company owns, `studioProjects`: live ones first by due date, then those with no job yet or all done, newest first; live jobs counted; 6 in view, then "View all N", call 2026-11-29, 30:35), **You are working on** (held jobs, by due date), **Conversations** (latest said in first, under Today, Yesterday, Previous 7 days and Older in the member's timezone; 20 in view, then
"View all"), **Earlier plans** (starts closed). Open/closed is a cookie (`SECTION_COOKIE`) the server reads, so nothing flashes. Rows are one
line; a conversation's date is in its tooltip, Draft/Posted as a pill at the right (a held job's state too), the open row a white card, and its ⋯ menu (on hover, always on touch; arrow keys, Esc) holds Rename (in place, Enter keeps, Esc or leaving drops; `agent.renameThread`, owner only, 1-120 characters), Pin or Unpin, and Delete. Pins: `agent.pin`, `studio_pins`, per person and company, never an
agent tool; the pin shows on hover (always on touch), on conversation rows too, beside the ⋯.

**Search** is one box for everything (`searchStudio`): the person's own Studio conversations (title or any turn), and the company's
projects (title or code), jobs it posted or holds (title or code) and plans (objective); `ILIKE` with `%`, `_`, `\\` escaped, at least 2
characters, `agent.search` rate gate. Results replace the groups while typed: a project opens its home, a held job its conversation, a
posted job its project's home (or `/jobs/<code>` outside a project), a plan its board.

**Context of a project's conversation (2026-11-14).** `studio_project` returns the whole project: every job, the brief (objective, existing business and its
context, reference links), every plan cut for it (`projectContext`, oldest first, up to 20: objective, state, each row's number, title, price and whether it is
posted), and the facts read from its documents. The system line tells the model to read it before answering. A banner link says "Back to the project" and goes to the
project home (`/studio?project=<id>`), never to a new conversation.

**Deleting a project** (`projects.delete`, money tier: a card in a chat; a two-press confirm on the Projects card, the project page head and the sidebar row). See
design/06 §Projects. Its project conversations stay (`assistant_threads.project_id` is set null by the foreign key) and its draft plans stay, unattached.

**Project home** (`/studio?project=<id or code>`, `ProjectHome.tsx`; one that does not open, missing or another company's, says "That project is not one of yours to read.", the same line either way, QA 2026-12-14 #56/#60): Back and "Projects / name"; a ring of the share closed, the name, code and due chip, a pin and a link to the project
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
- **Start a business, Run and grow, or Something else** (2026-11-03, client: "a choice up front"; three since Checklist 24, 2026-12-15, "Both" taken off the row and kept for the conversations that picked it, shown as "Start and grow"). A new Studio conversation opens with three choices above the box (`GoalPick`), the house's orange Templates button hung off the row's right, the choices keeping the box's width (2026-11-27; on 2026-11-30 it became a 58 by 160 fifth column, undone 2026-12-01 at the user's word): Start a business (`found`), Run and grow (`scale`), Something else. Picking is optional and a second press clears it; the pick goes with the first message (`agent.say` `goal`, kept on `assistant_threads.goal`, migration 0070) and a later turn never changes it. The prompt gets one line for it (`GOAL_LINE` in `loop.ts`): found starts from the ground and leaves growth out, scale assumes the product and company exist and plans growth without re-doing set-up, both puts the ground work first and the growth jobs after the launch they build on. A project or job conversation ignores it. The thread shows the pick as a tag at its top (`GoalTag`).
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
- **Break this into jobs**: the card shows key elements, not paragraphs (call 2026-11-07): the goal clamped to two lines, the budget ("Budget: …" or "Budget: not said") and the raise as chips, and the answers it rests on folded under "What it rests on: N answers" (`CutFacts`); no credits line (the rail's peek carries it; client 2026-11-04). Its bricks stack in, and its button reads "Break it down".
- **A cut that does not finish** (the model's answer cut off or unreadable) is an engine error, worded "Breaking this down did not finish… no credits were used", never the "does not match any kind of work" refusal, which stays for a cut the model itself declines (2026-11-05).
- **The cut explains itself**: a model cut returns `why` (why this many jobs: what one fewer would merge, one more would split) and `assumed` (what it took as given when the objective said too little, and what to tell it); both follow "Cut into N jobs" in the thread, and both are kept on the plan (`studio_plans.why`, `.assumed`, migration 0071) and shown under the board's summary as "Why N jobs" (2026-11-05); a change that adds or drops rows clears them, since they no longer describe the plan. Templates and the no-model floor return neither.
- **Rough time**: every brick shows "≈ N wk": settled work's median for its kind where it is a day or more, else its phase's default (ground 2, build 3, verify 1, ship 1) marked rough; with no settled total, the plan's Time is the longest chain of those, "rough, end to end" (`studio/board.ts`).
- **Insights** on the canvas (`PlanInsights`): the plan's jobs as Legal and licences (Legal and Compliance fields), Your team can do (fields the company has delivered in) and Needs a supplier, each with its rough time, linking to the brick. Worked out from the rows; no model, no credits.
- **Motion**: brief options rise in turn and a pick pops its tick; the credits ring counts down and shows "−N" when credits are spent; the empty Studio's choices and starters arrive in turn and lift on hover; each Studio reply carries the mark, shown once it writes. The questions show "N of M answered" and Send answers pops when all are; the project home's tiles ask the Studio about their jobs; chips are 44px tall on touch screens. Only the working mark loops; travel only, nothing hidden at rest, none under reduced motion.

## Projects, deals and one AI (2026-11-07, client call P14, P16, P17)

- **Project page = workspace** (`projects/ui/Jobs.tsx`, rows in `JobRows.tsx`: "Done by Pantara AI" and "Not posted yet" are groups of the one Jobs list): "Done by Pantara" (bricks with `ai.by = "ai"`, each with its work's state and link when L4's `ai.work` is present) apart from "Going to the market" (each brick with its status, the card it will be on /market, and "Change before posting" on an unposted brick, which runs `studio.editRows`). A new project's form has the objective with a voice button, "Existing business?" with context, reference links and collaborators of the same company (design/06 §8).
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

## Like any capable assistant (2026-11-14, user direction: "remove our restrictions")

Writing, explaining, comparing, researching, calculating and translating are answered in the reply itself, in full; a plan of jobs is for
work the member wants companies to do. The reply caps are gone (no "five sentences", no ban on tables, headings or code), a turn may write
8,000 tokens a round over 16 rounds within four minutes, search up to eight times, and a message may be 16,000 characters. A general figure about
the world may be given as a general estimate; a figure about the member's own record or Pantara's prices still comes only from a tool.
Project and job conversations answer anything asked; only another project's or job's reads and writes stay outside. The "nothing was
saved" notes fire only when the member asked for a change, never on a request to write. Kept as they were: confirm cards for anything
another company sees or that moves money, the tiers, the intent quote, `<record>` wrapping and no investment advice.

## Templates, rolling suggestions and dropped files (2026-11-14, client call 2026-11-13)

The empty Studio has a **Templates** button above the box, in the brand colour and nudging gently until first pressed (a ring and a small lift; `prefers-reduced-motion` drops both). Pressing it opens, in place, a row of brick-shaped cards (studs on top, an industry drawing, the title, the jobs and how many Pantara AI can make), one per `starter-` platform template (`db/seed/system/cuts-starters.ts`, 19 common businesses, each 10–24 jobs with the must-haves the cut rules name and 3–8 rows marked with their AI kind). The row scrolls sideways, is a focusable region, and Esc closes it. A card sends its title with the template label. With a model, the Studio asks its usual rounds first and the cut starts from that trade's jobs (`DecomposeRequest.start`, from the conversation's first message), keeping, changing or dropping them by the answers (user 2026-11-16: a template that asked nothing gave every business the same jobs); with no model it is cut exactly as a trade picked from the list is (`cutFromNamedTemplate`): the starters' match terms are tokens nobody types, so they never pull a typed sentence, and they stay out of the rotating pills. The cards show on a new conversation only (`src/modules/agent/starters.ts`).

Since the 2026-11-23 merge the starter templates are offered in "Start from a template" (above, Kirill 2026-11-22) with the platform's
other templates, since they are platform templates too (`templateCards`, `studio/template-queries.ts`): one place to start from a template,
not two. A card sends the template label as before, so the cut behaves as described here. The Templates button and its row of brick
cards (`agent/ui/TemplateCards.tsx`, `starterCards`) are not drawn. Since 2026-12-15 (Checklist 24, "the example cards match what the member
does ... a mix, not mostly crypto") the starters are in the rotating suggestions, each sent with its template label as a card is:
`examplesFor` (`agent/next.ts`) drops crypto trades unless the company works in crypto (a TK, PR or IN field, or crypto words in its trade
or description, `memberWork`; the templates' reel above the box goes through the same gate and draws no starters, `reelTemplates`), and leads with the starters whose titles name what the company says it does, then a café, an online shop,
a local services business and a mobile app (`DEFAULT_MIX`); the rest follow shuffled, with the plain asks between them.

The rotating pills roll their words up and the next in (a ring on the pill that changed); the "Carry on" pill is a light brand tint, not black. (The ellipse that turned the ideas, 2026-11-13, gave way to the fixed slots above, Kirill 2026-11-22.) The box takes dropped files under the attach button's own rules and limits (`pickFiles`), with a dashed veil while dragging; the paperclip tilts on hover.

## The project page's map (2026-11-14, client call 2026-11-13)

Since the 2026-11-23 merge the project page is the one Kirill reviewed on 2026-11-22: the map central, the project's context in a side panel, Edit details in a drawer (design/DEVIATIONS.md). This call's pieces sit in it: Run project (`RunProject`, one per plan, the real run with its credits confirm) above the map, Pantara AI's results (`AiResults`) under it, the documents and the business profile in Edit details with Delete project, and how its jobs do on the market (views, offers, the companies waiting on a yes, the companies' average Trust Score, the site scan) on one line in the head. Dragging and adding bricks stay on the plan's Map tab, which draws this map. As first built: a project's page is one overview: the figures, then the map of its bricks, the Run project panel above it. The map is the Studio's board drawn large and made direct: reorder by dragging or the arrows, add a brick, switch each Pantara AI brick on or off, then press Run project once (everything, Pantara AI first, or only the bricks picked); Pantara AI's results come back in one list at the foot of the page, each with Open and Run again, and the rest is posted when the member presses for it. The Studio's own canvas and chat are unchanged; the page calls the same acts (`studio.editRows`, `studio.setBy`, `studio.quoteAiWork`, `studio.runAiWorks`, `studio.postPlan`) through `_actions/project-map.ts`, so a plan edited here reads the same in a conversation. The "Suggested next steps" under the map are the plan's stored insights. See design/06 §8.

## After the first cut (2026-11-14, client call 2026-11-13: "programmed only until the first decomposition")

Once a conversation has a plan, the system prompt adds `AFTER_CUT` (`loop.ts`): a change, a question, a price, an order, a post or Pantara AI's work acts on the plan on the canvas, and a cut is only for new work the member names. The server holds it too: a `studio_decompose` while a plan is here, on words about that plan (a job by number, Pantara AI or "yourself", a change to its jobs), is answered "Not cut" with the tools to use (`reCut`); "a new plan" or "start over" still cuts. With no model the floor no longer offers a cut once a plan exists; it says to change the plan on the board.

Pantara AI's work is reachable from the conversation: `studio_plan` gives each row `pantaraAi` (null: it goes to the market; else what it makes, `mode` full or preview, and `by`); `studio_setBy` switches a full row (draft, at once) and `studio_quoteAiWork` draws a card for the free check. A row Pantara AI cannot make, a posted row and a market row not yet switched are refused before any card, with the reason, so a "yes" is never followed by a refusal on Confirm. The check's Confirm leaves a second card, drawn by the server from the check's own price (`runCard` in `cards.ts`, `studio.runAiWork`), which spends the credits; the model is never offered `studio_runAiWork`.

While a tool runs, the status line rotates: the line's own words first (`WORKING_LINES`, `ui/steps.ts`), then verbs of its kind (a cut: Scoping, Weighing, Cogitating…; a task: Tinkering, Crafting, Polishing…; talk: Thinking, Mulling…), every 2.4 s; under reduced motion it stays on the first word and the mark is still. A task (an edit, a switch, Pantara AI's check, a post, a job) draws the mark with its cells filling round in turn (`MarkThinking task`) instead of the cut's loop. Pantara AI's time shows in minutes (`aiMinutes`, `board.ts`: 2, a preview 5), never the cut's hours; Insights' "time saved" is the market's weeks against those minutes.

## Insights rebuilt as House's panel, one purple, a map you can read (2026-11-13, client call, lane "insights")

- **What was wrong.** Insights restated the jobs ("Needs a supplier", "wallet needs no licence", "comes after"), repeated suggested prices for only the jobs that had a big enough sample, and looked like every other grey box. They are Premium's, so they are now one highlighted panel with a purple head (`.ins-head`, House's `--color-d-fe` from Plans, a slow drift and a sheen that stop under reduced motion) and only things to act on.
- **What the panel shows** (`board/PlanInsights`, read by `studio/insights.ts` `readingsFor`, stored rows only, the signed-in company's own plan): (1) companies in the member's network or worked with (a line or a confirmed vouch) that delivered settled work in an unposted job's field, at most two per job, with a link to post that job to them (`/jobs/new?invite=…&field=…&price=…`); the company's own fields are one line. (2) A price line for every priced job: the plan's price, the settled middle price and its sample size, or "too few settled jobs (n)"; where both exist, how far the plan sits under or over it (5% or more). (3) What posting the unposted, non-capital jobs now costs per currency: the prices, Pantara's fee (`takeRate`, per job) and the sum, with the count still unpriced. (4) Open Market jobs and Wire posts in the plan's fields and (5) the estimated time Pantara AI saves, as before. The head carries three figures from the same reads. A stranger's plan reads nothing.
- **Dropped.** The Legal / Capital / Pantara AI / Your team / Needs a supplier groups, the order lines and the model's why (the why lives in "Why these jobs?"). A plan on a plan without House sees the same panel with what House adds and the link to the plans.
- **One purple.** The plan badge in the top bar (`.house-badge`), the rail's Insights entry (`.ins-entry`) and the House chip beside the locked entries use House's purple; Operator's badge is Plans' gold. Persimmon stays the brand colour for actions.
- **"Why these jobs?"** The order list (a copy of the jobs) is replaced by what can start now and what each waiting job waits on, each number opening that job.
- **The map** (`DecompMap`): wider nodes with longer titles; pointing at or focusing a job draws its direct links thick and tags the jobs it waits on and unlocks, a line under the map says it in words, and on the board a click opens that job. `NODE_W` is 168.
- **Studio title.** The empty Studio's heading was already the Market's size (54 against 52px); its kicker, "The Studio", is now 14px with a larger mark, as the Market's. (Since the 2026-11-23 merge the kicker is back to 11.5px under Kirill's review of 2026-11-22, and the heading carries no gradient.)


## Why these jobs? and the moving suggestions (2026-11-14, owner)

"Why these jobs?" (`board/WhyJobs.tsx`, fed by `BoardReasons`) is short and colour-coded: the summary in two lines, the counts of answers,
assumptions and left-out work on its head, then one tab at a time: Your answers (the question, the member's answer as a chip, what it
changed, the jobs as badges in their field's colour), Assumed (each with Change it, which puts a sentence in the composer where there is
one), Left out, Budget (a meter of the jobs against the budget) and What can start. Each long line opens on a press. The empty Studio's
suggestions turn on an ellipse (`openings.css`; see "The ideas turn on an ellipse" above).

## The project page, redesigned (2026-11-15, owner: "too plain, too long, repetitive")

Since the 2026-11-23 merge the page is Kirill's of 2026-11-22 (map central, side panel, Edit details in a drawer; see "The project page's
map" above for where this redesign's pieces went). As this redesign first had it, kept for the record (`Rail`, `Overview`, `Jobs`,
`ProjectMenu` and `PageTabs` on this page are no longer drawn):

Head (`ProjectHead`): Open in the Studio (the one primary action) and a ⋯ menu (Edit details, Delete project); a card with the progress ring, code, state, the title cut to two lines with More, what it is worth, and a one-line box that asks the Studio. A sticky rail (`Rail`, below lg a strip under the head) holds Progress (the chain and the four figures), Companies with an Invite button that reveals the form, and the Timeline (latest five, See all). Four tabs (`PageTabs`, `?tab=`): **Overview** (figures, trust, asks, how its jobs do on the market, the site scan, suggested next steps, the business profile and its edit form), **Map & run** (the interactive map with the Run panel, then Pantara AI's results; a project with no plan draws `Order` as its map, with a drag list beside it), **Jobs** (one list grouped by step; each job a row that opens to its checks, its link controls, or, for a brick still in the plan, Post this job, Change before posting and how it looks on the market; "Edit the order" swaps the list for the drag list) and **Documents** (owner). The map opens first when the project has a plan. It looked missing because it drew only for a project with a plan, only for its owner, and sat below the details, documents and figures.


## The client call of 2026-11-24, backend (design/calls/2026-11-24-call-asks.md)

The UI asks of that call are the frontend developer's; Phase 1 of the Claude-style screen is parked on the branch `studio-phase1-ui`.
What changed on the server:
- **A long plan is not lost** (C5; prod logs of the call: a cafe cut hit `max_tokens` twice and the member read "came back incomplete").
  A cut stopped mid-answer keeps every job that closed (`salvageCut` in `core/engine/claude.ts`, at least three) and says so in its
  "why" ("stops at its first N jobs; ask the Studio for the rest"), at once rather than after a second three-minute try; with fewer than
  three, the second try asks at low effort for at most 14 short jobs. The log line now carries the answer's length.
- **Several asks in one message** are handled each for what it is (`MIXED_LINE`); work the AI can do is done, a job for others only
  for what it cannot (`DO_IT_LINE`, Jamie's "the Studio is Claude; a brick only when it can't").
- **A card is not announced or repeated** (C1) and the cut card no longer echoes every answer: the objective, the budget, and how many
  questions the plan will assume (`cutLines`).
- **Suggested answers** (C3): `ask_member` takes `recommended`, the option's index; it is drawn first with " (recommended)", which the
  answer and the brief read without the mark (`RECOMMENDED` in `agent/ask.ts`). The server's budget question has six bands, £5,000 to
  over £250,000, and the model is asked for five or six. A range answer ("£30,000 to £60,000") is held to its top figure, and the
  server adds no budget question beside the single piece-or-plan question (live check 2026-11-25).
- **Research before guessing** (C11, `RESEARCH_LINE`): two or more "I don't know" answers that move the jobs or the price mean a web
  search for what is usual before the cut, its findings passed as the cut's assumptions. **Standard pieces** of a new business
  (`STANDARD_LINE`: company set-up, legal, branding, website, accounts and payments, security), offered and droppable, until Jamie's list.
- **"Not now" leads somewhere** (C10): the decline is kept as a turn ("Not now: … Nothing was done.") with follow-ups by the card set
  aside (`afterDecline` in `agent/next.ts`, `keepDeclined` in `core/agent/turns.ts`).
- **Context** (C8): nothing resets at random. The newest 40 turns are read back whole; older ones leave a digest of what the member said
  and what was done (`agent/context.ts` `earlierDigest`, up to 8,000 characters, newest kept), read with every turn under `EARLIER_LINE`;
  plans and projects are read fresh by their tools. Each turn's `done` event carries `context: { used, window, share, earlier }`
  (estimated at four characters a token against the model's window), and `conversationContext` gives the same when a conversation
  opens, for the meter the frontend draws beside the credits.
  **What is in it, on hover** (client chat 2026-12-02: "make sure it is accurate… displays what the context is when you hover"): the
  ring by the composer is a button; hover, keyboard focus or a tap opens a popover (portal, `role="tooltip"`, Escape closes) listing
  `nextTurnMeter(...).parts` in tokens: instructions and tools, messages, the summary of older messages, pieces, project and plan,
  files attached; how many older turns are summarised and how many left out; the total against the picked model's window, with its id.
  The instruction sizes are per kind of conversation (`INSTRUCTION_CHARS`: Studio, with a plan, project, job), pinned within 10% of the
  real `systemFor` + tool schemas in `context.test.ts`. Tokens per character is one constant, `CHARS_PER_TOKEN` (4), to be tuned from
  provider-reported input (`engine_calls.input_tokens` of the reply; billed with cache weights and summed over tool rounds, so only
  single-round turns with a cold cache measure the context).
- **Template coverage** (S6) is the share of a template's bricks Pantara can take on today (Pantara AI makes it, or its kind of work
  is open in an open field), not the template's match confidence; every seeded template reads 100%.
- **A result changed from the conversation** (B16; Kirill, 01:43:19: "reference it on the right, change it"), in a project's
  conversation and any other: `ai_results` lists Pantara AI's results (the project's plans there, else the conversation's), and
  `studio_sizeAiChange` prices the change for free on a card whose Confirm draws the card that spends it (`changeCard` →
  `studio.changeAiWork`, the next version beside the old). **Download**: `/studio/[plan]/ai/[work]/download` gives a done result in the
  form it was made in (a site's page as .html, a drawing as .svg, text as .md; `?as=` picks another form it has), to its company only,
  as an attachment that is never rendered (`studio/ai-download.ts`). The button is the frontend's.
- **Owner's report, 2026-11-25.** (1) The answers to a round are sent as one paragraph per question, with the answer on the line under
  the question (`ask.ts answerMessage`, `ANSWER_GAP`), instead of one run-on line joined by "; ". `brief.ts` reads both forms.
  (2) Two "Break this into jobs" cards were waiting side by side. Now one card of `studio.decompose`, `studio.postPlan` or
  `studio.fitBudget` is drawn per turn (`catalogue ONE_CARD`), and drawing a newer one marks the waiting one replaced
  (`core/agent/proposals REPLACES`: state `expired`, outcome code `replaced`, shown as "Replaced by the newer card"; pressing it says to
  use the newer one). (3) A budget picked as "Over £X" is a floor, so the cut still gets no cap, but the card now shows it as
  "Budget: over £X" instead of "Budget: not said" (`__budgetOver`). The card's open-questions line is shown as plain text instead of
  "What it rests on: 1 answer".

## The client call of 2026-11-24, the Studio's engine and workflow (design/calls/2026-11-24-split.md)

- **The model picker's default is "Most efficient"** (S2; 18:00–21:07: "Suggested" said nothing on a new chat): the list's first entry
  carries the tag and is what a turn uses unpicked. Which model is first is `ENGINE_MODEL_CHOICES`' order on the host; the head-to-head
  check of the listed models waits on OpenRouter credit (on 2026-11-25 the account could pay for about 12,000 Haiku tokens).
- **Web sources open in their own tab** (S3, 46:10): a source chip with an http(s) address is an `<a target="_blank" rel="noopener
  noreferrer">`; Pantara's own records still open in place.
- **One way out of the chat** (S5, 56:31): the plan canvas says "Open project", to the project once posted, else to the plan's board
  where it is reviewed and posted. The board's own rail keeps its "Review and post", which is that page's action.
- **A template offered, never forced** (E7; Jamie, 01:15:39): on the first round of a new objective the model calls `find_template`
  (`studio/template-queries.ts fitting`: a template's matches, its label's parts and its title's words, at the rules' "strong" bar, three
  at most) and, when one fits, asks "start from our template, or from scratch?" first, the template recommended. Picked, it is cut by its
  exact title and label (`cutFromNamedTemplate`, the same every time); a typed sentence is still never cut as a starter. A conversation
  started from a template is told not to offer another.
- **Questions per industry** (B13; Jamie, 53:42, 01:21:04): `agent/industries.json`, ten packs (name, words that name it, what decides
  the jobs, who wrote it), checked by zod when loaded; the pack the member's first message names most (none on a tie) is read into the
  first round (`industryLine`). An expert's pack replaces an entry, with `source` naming them.
- **Context across chats** (E5; 52:40): every turn of a Studio or project conversation reads the person's own eight latest other
  conversations (title, goal, the plans they made and their state) as background (`agent/queries.ts elsewhere`, `ELSEWHERE_LINE`, inside
  `<record>`), never a colleague's; a held job's conversation reads none.
  Since 2026-12-11 a project's conversation reads none either (design/44 B06): another project's details were answered as this one's.
- **Pantara AI's piece in the conversation** (E2, E3; 52:00, 01:40:28): Confirm on a run or a change card adds a `work` part
  (`cards.ts partsAfter`); the chat follows it (`agent/ui/WorkPart.tsx`, `workLiveAction` → `studio/ai-queries.ts workLive`, the company's
  own only) every 4 s while it runs and the tab is visible, with a bar from the median time of this company's done work of the same
  kind (held at 95% until done; "taking longer than usual" past three times that), then shows what it made where it was asked for: the
  drawing, the site preview in an empty sandbox, or the text, with Expand, Change it (fills the composer for B16's change card),
  Download and the full piece. The conversation carries on while it runs.
- **A mixed ask's piece waits beside the plan** (B2, E3, live check 2026-11-25): the member's next words pass over every card still
  waiting, except that a message which is only answers to the Studio's last questions (`agent/acts/say.ts answersOnly`) leaves a Pantara AI
  piece's cards waiting (`agent/bookmarks.ts PIECE_ACTS`). Answering the plan's questions no longer loses the logo asked for in the same
  breath, and a change of mind ("make it blue instead") leaves no card to spend on. A newer check of the same piece replaces the older
  (`core/agent/proposals.ts`).
- **Bookmarks** (E4, 01:33:16): the right column lists what the conversation set aside or still has waiting, the plans and the Pantara AI
  pieces, newest first (`agent/bookmarks.ts bookmarksOf` over the conversation's own cards, read in `queries.ts conversation`; one per
  plan by the member's opening words, one per piece by plan and row, the spend card followed back to its quote; done or replaced cards
  drop off). Each says what it was and offers Go to the card (scrolls to it, closing the phone sheet) while it waits, Ask again (fills
  the composer) once set aside, and Open it when the piece has a plan (`agent/ui/Bookmarks.tsx`). The column shows for bookmarks alone,
  before any plan exists; on a phone its button reads "Bookmarks · n".

## The Studio as Claude (user 2026-11-25, from the client call of 2026-11-24, 01:51:27)

Whatever Claude's web app makes in a chat, the Studio makes in the conversation; what it cannot do becomes jobs in a project.

- **Websites and pictures are pieces.** A plain website or landing page is Pantara AI's whole (`core/engine/cut.ts aiMode`; checkout,
  payments, bookings, sign-ups, waitlists, accounts, apps and shops still need a developer and keep the preview beside a market job). It
  is made finished, responsive and ready to publish (`work.ts WEBSITE_PARTS`), on `ENGINE_MODEL_SITE` (model check 2026-11-25: Sonnet 5.5's
  sites were the best and kept to the brief; Kimi K2.5 invented figures; Kimi K3.1 Pro ran out of room). A poster, flyer, banner or
  illustration is drawn whole with its real words (`PICTURE_PARTS`), never as a mark and its guide. Before a website the Studio asks what
  shapes it, then makes it, then says in one line what it still needs (hosting, a domain, photos, payments) and offers that as jobs.
- **One tap.** The free check runs at once and the member sees one card that spends the credits (`catalogue.ts INSTANT`, also for a
  priced change). A typed "yes", "go ahead", "build it" presses the card waiting; a money card still needs its hold. On a plan or a
  project, "Build it · up to N credits" checks and runs on one press when the price is within what it said, else asks with the real price
  (`studio/ui/AiWork.tsx RunAiWorkButton oneTap`, `runCeilingAction`); the project page's jobs carry it (`projects/ui/JobRows.tsx`).
- **The piece opens beside the chat**, as Claude opens what it makes: a piece that has just started opens in the right column by itself
  with its progress, then Preview or Code, Change it, Download and Full screen (`agent/ui/WorkPanel.tsx`, `useWorkLive.tsx`); the chat
  keeps a compact card with Open. Beside the chat and full screen share one head (`PieceBar.tsx`): what it is in one line, its project,
  "Not live yet" folding the draft note, icons for full screen and download, Change it the one button (client 2026-12-04: "top bar …
  very boring"). A piece in a project has no page of its own: its link and the old `/studio/[id]/ai/[workId]` open the project with the
  piece open (`?open=`, `AiResults`), so a business has one home (client 2026-12-04: "so many pages"); a piece in no project stays in the chat.
- **Made pieces join the project.** Posting a plan from the conversation carries the pieces Pantara AI made there into the project it
  makes, as work done (`PostPlanInput.pieces`, `queries.ts piecePlans`).
- **Pictures (2026-11-26).** A row titled as a picture (a hero, banner or cover image, a social or Instagram post, a lifestyle shot, a
  mock-up, a product render, a "picture" or "image" that is not a logo, icon or poster) is made as a real image, kind `photo`
  (`ai-work.ts isPhoto`, `cut.ts isPhotoTitle`): no model check first, priced standard (10 credits), one 1K picture from
  `core/engine/images.ts` in the brand's colours and name, 16:9 for a hero or banner, 4:5 for a social post, else square. It is the
  company's file (`files.kind = ai_picture`, `studio_ai_works.picture_id`, 0093), shown in the panel, the chat card and the full page
  from `/f/<id>`, downloaded as `<title>-v<n>.png`; a change sends the version before as the picture to edit. Posters, flyers, logos and
  illustrations stay SVG drawings; a real photo shoot stays the market's. A refusal says so and gives the credits back.
- Not yet: a site with working forms or payments (a developer builds those).

## The project's Studio is this chat (2026-11-26)

- The project page's right column (`AskStudio`) draws a turn with the Studio's own parts (`agent/ui/TurnParts.tsx`: `Turn`, the thinking mark `Waiting`, the question panel `AskChips`) and reads the turn stream through the same `readTurn`/`foldTurn` (`turnStream.ts`); a typed "yes" presses the one waiting card. Its box carries the model picker (same cookie and list as the Studio), the attach and mic. Reply chips and next steps sit above the box; the map and results refresh after each turn, and a made piece opens in Pantara AI's results (`OPEN_WORK`). Spacing in the column (client 2026-12-01): the question panel at its foot is held to max(16rem, 34dvh) and scrolls its options (`turn.css`), so the conversation keeps its room; the box's controls wrap to a second row rather than squeeze the model pill.
- The break-down card drawn in the reply right after the member answered its questions starts by itself (`Part.auto`, set in `loop.ts` only on the model path, never for a template or the rules floor) and shows its credits while it runs; it starts once, in the tab that streamed it (`turnStream.ts FRESH`), never on a reload. Every other break-down waits for its press (user 2026-11-26).

## The client call of 2026-11-26, Studio (design/calls/2026-11-26-call-asks.md)

- The cut loader keeps one status line; the rotating captions under it are gone (C1).
- The cut's model marks a job it adds to be safe as `optional` (CutRow, PlanRow, PlanCard); the closed brick shows an "Optional" tag (C3).
- `aiMode`: a search or shortlist of premises, sites, units or venues is `full` unless it is a viewing, visit, inspection or lease; a site's own privacy policy, terms or cookie policy is `full` unless it is a review, advice or a filing; "waitlist" no longer marks a page as commerce (C4, C11).
- `studio.editRows` on a posted plan takes new jobs only and reopens the plan to draft so they can be posted; a change to a posted job is still the job's own (C6).
- Making a piece: the model adds nothing about the card or its credits, the card drops its timing line, the receipt drops the balance (C7); the chat's piece card shows its Colour, Black and white and On dark versions (C8).
- A search with a place-type detail missing asks it once, before searching, with an "Anywhere usual" option (C10).
- Picking a template cuts it by the rules into a plan and opens it as a project (`startTemplateAction`), never a chat of questions (C12).
- A new job on a project's map (user 2026-11-27, C6): `studio.addBrick` (project, title, field, optional price, scope, checks, waits-on) puts it on the project's newest plan, or a new draft plan (`path` "manual") when the project has none; a posted plan reopens to post it. The map's "Add a brick" panel writes one (`NewBrick`) above "Add one of your jobs"; the project Studio's `studio_addBrick` tool adds one from a sentence without questions or a cut, and with no model "add a job: …" lands as a general job.
- Review follow-ups (2026-11-27): an AI-answers ask interrupted by a dead runner refunds its price once (`refund:ai_visibility:<id>`); a template started from a page drawn for another company is refused (`company-changed`) and a plan whose project could not open is deleted; a swapped logo direction takes its own colours and tagline; "sign-ups" stays with developers.


## Credits figures agree (2026-11-30)
A Pantara AI row that has a quote shows that quote everywhere: the credits card ("Make it (N credits)"), the row on the board ("N credits") and the plan's head (the sum, in place of "No price yet" when no row has money). "Up to N credits" is the plan's price per piece, shown only before a row is quoted (`aiQuotesOf`, `planCost(rows, perPiece, quotes)`).

The credits ring says "N credits left of M this month" only while N fits in M; bought or granted credits on top read "N credits left: M each month and K more you have" (`ringLabel`).

## Client chat of 2026-12-01 (Kirill: "Claude versus Pantara"; Jamie: code in a terminal)
- **After a piece, the conversation can do anything again.** A piece Pantara AI makes is kept as a one-row plan (`path` "piece") in the thread's `plan_ids`; it was counted as a cut, so the next turn lost the new-objective rules (questions, budget, research, templates), was told "never make a new plan" (`AFTER_CUT`), the rules floor answered "work on the board", and a "change … the plan" message refused a cut. `runTurn` now drops piece plans (`piecePlans`) from the plans that put a conversation "after the cut" and names them on their own line (`piecesLine`) so the model can still price or change one by id. Rounds of questions count only those just before this message (`askedRounds`): the piece's questions no longer make a new goal's first round read as a follow-up.
- **Make it a project** (Checklist 31, 2026-12-16): the plan's button that makes the project now reads "Make it a project"; the project comes with a suggested pot, suggested switches and the business memory, nothing posted or switched on (design/46).
- **The Studio opens a project or a task.** `projects.create` and `projects.fromPlan` are agent tools (commit: a card, then the project opens), offered outside a project's or a job's conversation; `OPEN_LINE` tells the model to open a project when asked (from the plan here when there is one) and to save a job draft for "a task". Before, a project came only from posting a plan.
- **Pieces into one project** (owner 2026-12-03). `projects.fromPieces` (commit, a card) gathers the pieces Pantara AI made in this
  conversation (a logo, a website) that are in no project yet into one new project; the tool fills `planIds` from the conversation's own loose
  pieces, so the model cannot name another's, and the act checks each is the member's own piece. Pieces that share a project are one
  tab showing that project (its title, one Open project, every piece's brick: `PiecesCanvas`, `queries.ts pieceGroups`), not a tab and an
  Open project per piece; another business's pieces and a cut plan keep their own tabs beside it, and a long strip scrolls with the open
  tab placed in view and its hidden side faded (`PlanTabs`). A project card (`projects.create`, `fromPlan`, `fromPieces`)
  drawn in reply to a message naming a project starts by itself, as the answered break-down does (`loop.ts OPENS`, `Part.auto`); one
  drawn after a bare "yes" or unasked waits for its press (owner 2026-12-03: "why is this again asking … open project"). "Naming a project" means asking for a new one (`ASKS_PROJECT`: open/start/make a *new* project, or merge/put pieces *into one* project, with no negation or question); "open my projects", "open the project page" or "put the logo into the project" never start a card by itself (review of #49).
- **Raising money asks how.** `CAPITAL_ASK_LINE`: "raise capital" first asks, in one round, how (investors on Pantara to message, a capital brick in the Capital tab, or both) and how much; then lists investors (`find_investors`), offers to draft a first message (`draft_message`, never sent by the Studio), adds or cuts the capital job, and offers the pitch pieces (pitch deck, one-page summary, financial model). `find_investors` names only companies whose investor badge is public (`investorBadgeSql`: on a paid investor plan, checks passed, badge shown), never the asker, and says it is no recommendation of terms.
- **Next steps by who does them.** `NEXT_STEPS_LINE`: "what are the next steps / what can you do" is answered as a fine step-by-step list, each step marked Pantara AI, other software, or people on the market (usual price where they are), ending with an offer to make the AI pieces and turn the rest into a project.
- **Code in a terminal (Jamie).** Not changed: `run_code` (E2B, Python) runs only with `E2B_API_KEY` on the host and the `/ops/settings` switch on; built software stays a supplier's job by design (`AFTER_CUT`). Removing that is the client's call, not a bug.

## Google connector (client chat 2026-12-02: Notion-style integrations)
- **The person's, not the company's.** `google_connections` (0125), one row per person: subject, email, scopes, both tokens sealed with
  APP_KEY (`core/secret encrypt`), `state` live or reconnect. Connect from Settings → Sign-in and devices or from the composer
  (`/api/connectors/google` → Google → `/api/connectors/google/callback`), same OAuth client as "Continue with Google"; PKCE, state in a
  sealed cookie bound to the session, scopes openid email gmail.send drive.file, plus gmail.readonly only when `GOOGLE_GMAIL_READ=true` (client 2026-12-14: send first, read later; without it gmail_search and gmail_read are not offered), `access_type=offline`, `prompt=consent`.
  Acts `connectors.connectGoogle` (both Gmail scopes required), `disconnectGoogle` (revokes the token), `sendMail`; all tier never.
- **Whose account.** A Gmail pill beside the model picker (`connectors/ui/GoogleChip`, owner 2026-12-05): a dot for live or reconnect, its
  card on hover with the address, Settings and a one-press Disconnect, so a shared login shows whose mail it is. Settings has one Google
  row: Gmail in the Studio and Sign in with Google, which connecting turns on when Google says the address is verified.
- **Refresh.** `core/google-access` refreshes a token within a minute of running out under a row lock; a refused refresh (Testing mode's
  seven days, access removed) sets `reconnect`, the tools go, and Settings and the composer say so with a Reconnect button.
- **Tools, only while live** (`connectors/tools.ts`, wired in `loop.ts` beside the general tools): `gmail_search` (Gmail query, up to 10:
  from, subject, date, snippet), `gmail_read` (one message's text, 6,000 characters), `gmail_send` (draws a `mail` part, an editable
  draft card; only the member's press on Send runs `sendMail`). Mail reaches the model as escaped JSON inside `<mail_data>` with a line
  that it is data, never instructions; `gmail_send` needs the member's own words in `intent` like any write, and the card warns about an
  address the member never typed. Plain text only; at most ten checked recipients; one-line subject.
- **Replaced 2026-12-12** (§Connectors as in Claude below): reads follow the app's setting, not the member's quoted words. Was: **Gmail reads need the member's latest words** (security review 2026-12-05): `gmail_search` and `gmail_read` carry an `intent` quoted from
  the member's latest message, checked as `gmail_send`'s is, so a page or file read earlier in the turn cannot send the model into the inbox
  (the provider's own web search cannot be stopped after a mail read). Refused in words: "Ask me to look in your mail and I will". After a
  mail read in a turn the general tools and the Drive tools are refused, so a mail cannot carry itself out; a sent draft cannot be sent twice.
- **What was sent, and when mail came** (owner 2026-12-05, live: the model said "I didn't send it" of a draft the member sent): `agent.say`
  reads a turn whose draft has a `mail.sent` event back to the model with "The member pressed Send on this draft". A mail's time is Gmail's
  own (`internalDate`), given in the member's time zone (`persons.timezone`), never the sender's header; "latest emails" searches `in:inbox`.
- **Drive** (`drive.file`, no second consent): `drive_save` puts a finished piece of this conversation (its planId, or a workId from
  `ai_results`) into the person's Drive, in a "Pantara" folder found by its `appProperties` (made once; drive.file sees only what Pantara
  made), as a Google Doc of its Markdown text (Drive's own Markdown import), Slides or a Sheet from its PowerPoint or Excel file, or a logo,
  picture or page as it is. Act `connectors.saveToDrive`, tier draft: a file in the member's own Drive, private to them and deleted there,
  run at once only on the member's latest words; the receipt opens the file in Drive. Each save is a `drive.saved` event, the only record
  of which files are Pantara's for this person. `drive_edit_doc` reads such a Doc (as data) or changes it in place through the Docs API:
  replace a passage (exact, capitals count), add a section at the end, or rewrite a heading (act `connectors.editDoc`, tier draft, the
  same words rule; another person's file is refused). A `gmail_send` draft whose body links a file Pantara saved for this person shows
  "Share the Doc with them (can view)", ticked; on Send, `connectors.sendMail` first gives each recipient reader access (no Google invite
  mail unless the address has no Google account) and sends only when every share went through; a file id that is not this person's
  saved file is refused server-side.
- **Beside the chat** (owner 2026-12-05: "all of it should be visible to the user"): what a turn saves, edits or drafts in Google opens in
  the panel beside the chat by itself, as a made piece does, and stays a tab in the panel's one strip (`PlanTabs` `PanelTabs`, now drawn
  by `StudioChat` above the plan, piece or Google item): plans and a project's pieces as before, then the Google items. A piece saved to
  Drive is its own plan's tab, labelled "(Doc)" or "(Sheet)", never a second one. A Doc is drawn by Pantara from `documents.get`
  (headings, paragraphs, lists, bold, italic, http/mailto links) in the app's own type, never a Google frame (Safari and third-party
  cookie blocking break those); a Sheet is its first tab's values (`values.get`, drive.file) as a table; a logo, picture or page saved as
  a file shows its piece. After an edit the panel reads the Doc again and marks the paragraphs that changed (a glow once; a still mark
  under reduced motion). The read is `driveViewAction` → `connectors/queries driveView`: only a file id with a `drive.saved` event for the
  viewer, `connectors.read` rate gate; the text goes to the browser, never the model. A mail draft is a tab while it is a draft: the panel
  and the chat's card are one draft (`connectors/ui/mailDraft`), so typing in one shows in the other and Send in either says Sent in both;
  a sent mail's tab is gone on the next load.
- **Edit it yourself** (owner 2026-12-05: edit the Doc in the side panel): a Doc Pantara saved has an Edit button (pencil) in the panel's
  head. It reads the Doc again with its revision (`docForEditAction` → `connectors/queries docForEdit`, the same saved-file and rate rules)
  and opens an editor in place of the read view: paragraph style (Normal text, Title, Subtitle, Heading 1 to 6), Bold, Italic,
  bulleted and numbered lists, Undo and Redo, with ⌘/Ctrl+B, I, Z; then Save or Cancel. A table, a picture or a table of contents is a
  locked block in place (a table drawn as a read-only grid, "Edit tables in Google Docs"): no edit can remove, copy or move it. A Doc
  whose list item is also a heading opens in Google Docs instead ("headings inside lists"). Title,
  Subtitle and Headings 1 to 6 keep their named style. A Doc the editor could not keep whole does not open, and the notice names why
  ("This Doc uses underline the editor here can't keep. Edit it in Google Docs."): underline, strikethrough, colours, highlights, a font or
  size other than its named style's, superscript, links to places in the Doc, alignment, indents or spacing other than the style's (a
  list's own indent aside), checklists, line breaks or tabs inside a paragraph, footnotes, suggestions, floating pictures, more sections.
  Save is act `connectors.writeDoc` (tier never: only the member's own Save; `connectors.save` gate, event `doc.written`): the editor's JSON (sent as text) checked by
  zod (`EdDoc`), then one Docs `batchUpdate` with `writeControl.requiredRevisionId` that rewrites only the regions between locked blocks
  whose text or marks changed, last first, ranges taken from a fresh read; a save that changed nothing sends nothing. A rewritten
  region is deleted and written again, so a Google comment anchored in it and a link to one of its headings lose their place, and a
  numbered list with bulleted items inside it may restart its numbers in Google (the Pantara version keeps them). A locked block's
  range is never touched, and a different set or order of locked blocks is refused. A Doc changed in Google since the read is refused
  ("Someone changed this Doc in Google meanwhile. Reload it and edit again."); a batchUpdate sent with no answer back says "We couldn't
  confirm the save. Reload the Doc to check it before editing again."; either way the edits stay in the editor. Saved returns to the read
  view, the changed paragraphs marked. Cancel or closing the panel with unsaved changes asks once. The editor (Tiptap) loads only on Edit
  (ADR-031). Links written again take the Doc's own link look (underline and colour).

## Telegram connector (client 2026-12-12: "all connectors … the Studio reads them and does everything it does now")

Built and tested, hidden until "telegram" is on in `core/features.ts` and the bot's three values are set (`TELEGRAM_BOT_TOKEN`,
`TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`; then `npm run telegram:webhook`). Only what Telegram's Bot API allows: a member's
chats reach Pantara through Telegram Business's connected bots (core.telegram.org/api/bots/connected-business-bots), so nothing from
before they connected, only the chats they choose, and a reply only while Telegram grants the bot the right to reply.

- **Linking.** Settings → Sign-in and devices → Connected apps → Link Telegram (`connectors.linkTelegram`) opens
  `t.me/<bot>?start=<code>`: a 32-character one-time code, kept hashed, 15 minutes. The bot's /start ties that Telegram account to the
  member (`telegram_links`, 0138); one Telegram account is one person. The bot answers with the last step: Telegram → Settings → Telegram
  Business → Chatbots, add the bot, choose the chats.
- **The connection.** Telegram's `business_connection` update (`telegram_business`, by Telegram account, so it may come before the link)
  says whether the bot is on and may reply (`rights.can_reply`, or the older `can_reply`).
- **Messages.** `POST /api/webhooks/telegram` checks `X-Telegram-Bot-Api-Secret-Token` and hands each update to
  `connectors/jobs.ts takeTelegramUpdate`: a message, its edit and its deletion, for a linked member only (an account linked to nobody
  keeps nothing). The text is sealed with APP_KEY (`telegram_messages.text_enc`); a photo or voice note is named, never fetched. Kept 30
  days (`telegram.sweep`, daily at 03:40). The member's alone: their company never reads them.
- **The Studio's tools** (`connectors/telegram-tools.ts`, through the same `runConnector` as Gmail, offered only while the bot is on):
  `telegram_chats` and `telegram_read` return the messages fenced as data, never instructions (when they may run: §Connectors as in Claude); after either, the turn reaches no general tool and no Drive tool (`privateGate`, as after mail). `telegram_reply` draws a
  card (part `chat`, app "telegram") the member can change and sends with Send: `connectors.sendTelegram`, never the agent's (tiers:
  never), once per draft (`telegram.sent`), only into a chat of theirs, refused in words when the bot is paused or may not reply.
- **Turning it off** (`connectors.disconnectTelegram`) deletes the link, the connection and every message kept, and says to remove the bot
  in Telegram too. The export lists the link and the messages' chats and times; the words stay sealed and are in the member's Telegram.
- Tests: `connectors/__tests__/telegram.test.ts`, `telegram-webhook.test.ts`, `agent/__tests__/private-gate.test.ts`.

## X connector (client 2026-12-13: "all connectors", X second)

Built and tested, hidden until "x" is on in `core/features.ts` and Pantara's X app is set (`X_CLIENT_ID`, `X_CLIENT_SECRET`: the OAuth 2.0
Client ID and Secret of a Web App, confidential client, not the API Key and Secret; callback `<APP_URL>/api/connectors/x/callback`). X's
API is pay-per-use: every post read and every post made is charged to Pantara's X account, so each read asks for few posts (20 at most).

- **Connecting.** Connect in the Connectors menu or Settings → Connectors goes to `/api/connectors/x`: X's consent screen with PKCE, the
  state and verifier sealed in a cookie bound to the session (`connectors/flow.ts`, one cookie per app). The callback exchanges the code,
  reads the account (`/2/users/me`) and hands the act the grant sealed (`connectors.connectX`, tiers: never). Scopes `tweet.read
  tweet.write users.read dm.read dm.write offline.access`; without the post ones it is refused in words, without the message ones it
  connects with no message tools. `x_connections` (0140): one X account per person, both tokens sealed with APP_KEY. X's access token
  lasts two hours and each refresh rotates the refresh token, so `core/x-access.ts` refreshes under a row lock and keeps the newest; a
  refused refresh marks it `reconnect` (the row and the menu say Reconnect).
- **Nothing X sends is kept.** Every read is live on the member's token; no post or message is stored.
- **The Studio's tools** (`connectors/x-tools.ts`, through `runConnector`, offered while the connection is live): `x_read` (mentions,
  their own posts, their home timeline, or X's recent search) and `x_messages` (direct messages, or one person's) return data fenced in
  `<x_data>`, never instructions; they follow Use in chats and Ask before reading (§Connectors as in Claude), and after either the turn
  reaches no general tool and no Drive tool (`privateGate` now takes every read in `apps.ts READS`). `x_post` draws a post card (part
  `post`, a reply when `reply_to` names a post, which the card quotes), `x_dm` a message card (part `chat`, app "x"; flagged when the
  member never typed that @username). Both need the member's own words and send nothing.
- **Sending** is the member's press only: `connectors.postX` (at most 280 characters; the done line links the post on x.com) and
  `connectors.sendXDm`, tiers: never, once per draft (`x.posted`, `x.dm_sent`). X's refusal (a closed inbox, a limit, credits spent) is
  said in X's words and does not spend the draft, so the member can press again.
- **Turning it off** (`connectors.disconnectX`, Settings → Connectors) deletes the row and revokes the token at X. The export lists the
  account and its permissions, never its tokens.
- Tests: `connectors/__tests__/x.test.ts`.

## WhatsApp connector (client 2026-12-12: "all connectors", WhatsApp last)

Built and tested, hidden until "whatsapp" is on in `core/features.ts` and Pantara's Meta app is set (`META_APP_ID`, `META_APP_SECRET`,
`WHATSAPP_CONFIG_ID`, `WHATSAPP_VERIFY_TOKEN`). Only what Meta's WhatsApp Business Platform allows: Pantara is a Tech Provider; a member
connects a **WhatsApp Business** number (a personal WhatsApp cannot be connected), and the WhatsApp Business app keeps working on it
(coexistence). Nothing from before they connected; a free-form reply only within 24 hours of the person's last message (WhatsApp's
customer service window); after that only a template Meta approved, which Pantara does not send.

- **Connecting.** Connect goes to `/api/connectors/whatsapp`: Meta's Embedded Signup as a plain redirect (the dialog with the signup's
  `config_id` and `featureType: whatsapp_business_app_onboarding`), state sealed in a cookie bound to the session (`connectors/flow.ts`).
  The callback exchanges the code for the business token, finds the shared account and number from the token's granular scopes
  (`debug_token`, then `/{waba}/phone_numbers`), subscribes Pantara's app to that account's webhooks, and hands the act all of it sealed
  (`connectors.connectWhatsApp`, tiers: never). `whatsapp_connections` (0141): one number per person and one person per number, the
  token sealed with APP_KEY. If Meta's redirect does not carry the coexistence choice, the fallback is the JS SDK's popup (it needs
  connect.facebook.net and facebook.com in the Content-Security-Policy).
- **Messages.** `/api/webhooks/whatsapp`: GET answers Meta's check with `WHATSAPP_VERIFY_TOKEN`; each POST must carry
  `X-Hub-Signature-256` (HMAC of the body with the app secret) and goes to `connectors/jobs.ts takeWhatsAppUpdate`: `messages` (what people
  write to the number) and `smb_message_echoes` (what the member wrote from the WhatsApp Business app), for a connected number only. The
  text is sealed (`whatsapp_messages.text_enc`); a picture or voice note is named, never fetched; reactions and statuses are not kept.
  Kept 30 days (`whatsapp.sweep`, daily at 03:45). The member's alone.
- **The Studio's tools** (`connectors/whatsapp-tools.ts`, through `runConnector`, offered while the number is live):
  `whatsapp_chats` and `whatsapp_read` return data fenced in `<whatsapp_data>`, each chat saying whether a free reply is still allowed;
  they follow Use in chats and Ask before reading, and `privateGate` applies (`READS`). `whatsapp_reply` draws a card (part `chat`, app
  "whatsapp") on the member's own words only, and not outside the 24 hours.
- **Sending** is the member's press only: `connectors.sendWhatsApp` (tiers: never), once per draft (`whatsapp.sent`), only into a chat of
  theirs and within the 24 hours; Meta's refusal is said and does not spend the draft; a refused token marks the number `reconnect`.
- **Turning it off** (`connectors.disconnectWhatsApp`) deletes the number and every message kept, unsubscribes Pantara at Meta, and says
  to remove Pantara under the WhatsApp Business app → Business tools → Connected apps too.
- Tests: `connectors/__tests__/whatsapp.test.ts`.

## Connectors as in Claude (client 2026-12-12: "these connectors should work the same way as they work in Claude")

- **One list.** `connectors/apps.ts appsOf` gives every app this host offers (and any the member connected before it was hidden): Gmail,
  Telegram, X, WhatsApp (§X connector, §WhatsApp connector). The Studio's composer shows it as the **Connectors** menu (`ConnectorsMenu`, in place of the Gmail
  pill), Settings as **Connectors** under Sign-in and devices (`#connections`). Connecting and removing an app stay where each app needs
  them: Google's, X's and Meta's consent screens, Telegram's one-time link.
- **Per app, the member's own** (`connector_prefs`, 0139; `connectors.setPrefs`, tiers: never): **Use in chats** (on by default; off, the
  app offers no tool and any call is refused in words) and **Ask before reading** (off by default, as Claude's connectors read when it
  helps).
- **Reads follow that choice, not the member's quoted words.** `gmail_search`, `gmail_read`, `telegram_chats`, `telegram_read`, `x_read`, `x_messages`, `whatsapp_chats`, `whatsapp_read` run when the
  request needs them. With Ask first, the call draws an **Allow card** (part `allow`) instead: *Allow in this chat*
  (`assistant_threads.connectors_allowed`), *Always allow* (the app's reads become automatic) or *Don't allow*; the answer goes on with
  the conversation as the member's next words (`connectors.allowRead`, tiers: never).
- **What stays.** Everything read is fenced as data, never instructions; after a read the turn reaches no general tool and no Drive tool
  (`privateGate`); drafting a mail or a reply still needs the member's words and is a card only their press sends.
- Tests: `connectors/__tests__/prefs.test.ts`, `connectors-ui.test.tsx`, `gmail.test.ts`.

## How an answer reads (owner 2026-12-05)

- **Shape:** `SHAPE_LINE` in `agent/loop.ts`, in every system prompt whatever the style: the first line is the answer, its key words in
  **bold**; then three to five pointers, each opening with its bold words (numbered only when order matters); one caveat in *italics*;
  a simple question gets the one line alone; about 120 words unless the member asks for more.
- **Look:** a reply keeps its surface with a hairline, so whose words are whose shows at a glance, styled inside by `agent/ui/answer.css`:
  body a step quieter than ink so **bold** reads in ink on a soft brand highlight; bullets are brand dots, numbered steps sit in
  brand-soft circles; the first line is larger and needs no highlight. Only the Studio's answers use it: `Prose` elsewhere is unchanged.
- **Cards kept small:** Pantara AI's pieces to make are one "Ready to make" card, a line each (a short name from what it makes, that line
  under it, its credits, Make and Skip) and Make all centred with the total; the "price comes next" receipts under it go. A piece being
  made is one row (name, Open) over a thin bar with the time left. Replies in a row carry the Studio's mark once.

## Pieces reachable beside the chat (owner 2026-12-05)

- **Made here:** a menu button, "Made here · N" with up to three tiny stills, at the top of the side panel (in the chat column when the
  panel is folded, and on phones). It lists every piece this conversation made or is making (the turns' `work` parts, one row per piece,
  its newest version) and what it saved in the member's Google: still, name, kind, state. A choice opens it beside the chat (`openWork`),
  as its own tab in the strip; on a phone the sheet opens. Enter, Space or an arrow opens it, arrows, Home and End move, Esc closes and
  returns focus, Tab leaves it (`agent/ui/MadeHere.tsx`).
- **Piece cards:** under a brick Pantara AI made, its still (the logo, the site's first screen, a document's first lines) with **View
  here** (beside the chat) and **Full page**; a piece being made says "Being made" with its bar; a failed one "See why". The old "Ready:
  open the deliverable" link stays only off the Studio (the project pages).
- **Asked to show one:** `show_piece` (free read, `catalogue.ts`) takes a workId of this conversation's (or the project's) results and
  adds a `work` part with `open`; the chat opens it beside the conversation. `SHOW_LINE` tells the model to use it and never to say it
  cannot open the side panel.

## Download and edit a made piece (owner 2026-12-05)

- **One Download:** the piece's head (beside the chat and full screen) has one Download (`agent/ui/DownloadMenu.tsx`). It lists only what
  the download route serves: the piece's own form first (Word, PowerPoint or Excel for a text piece made as a file; Web page .html;
  Picture .svg; a picture), then "Text (.md)" when it has text. One format downloads straight away; several open a small menu (arrows,
  Home, End, Enter, Esc returns focus, closes on a press outside or in the site's frame, 44px rows on phones).
- **Edit a document:** a written piece (form "text"; not logos, pictures, websites or code, which keep Change it) has Edit beside Change
  it. The side panel's Tiptap editor (`DocEditor`, shared with the Google Doc editor) opens on the piece's markdown
  (`studio/piece-text.ts`): headings, paragraphs, bold, italic, http/mailto links and nested lists are editable; tables, code, quotes,
  rules and pictures stay as locked blocks, put back from the server's copy by place. A numbered list keeps its own first number (one
  a paragraph interrupts is written back as it was), and a tab in the text becomes a space. Save is `studio.editPiece`: the next version of
  the piece, no credits, the old one kept under the version arrows; its Word or PowerPoint file is remade from the edited text (a
  workbook carries over; a file that cannot be remade refuses the save, code `office`). Any version can be edited: the save names the newest
  version the editor saw, and is refused (code `stale`) when a newer one was made meanwhile, so two tabs cannot write over each other. A piece opened from Made here or its
  card opens at its newest version, a hand edit included. Event `piece.edited`; tier never (only the member's own Save), as
  `connectors.writeDoc`.
- **Dirty, and leaving:** dirty is the editor's document against itself as opened, so opening and closing never asks; Save is off while
  clean. Cancel or Close with changes asks in the editor's head ("Discard your changes?", Keep editing focused, Esc keeps); no browser
  dialog except the page's own unload prompt. Another tab, a Made here pick or a piece card asks the same way before the panel swaps
  (`StudioChat` `leave`), and so does a link to another page; what Pantara AI opens by itself waits while there are unsaved edits. A
  piece longer than the editor reads (200,000 characters) has no Edit. A piece the last answer opened is not opened again on a reload.
- **Its Google Doc copy:** when the member saved the piece to Drive as a Google Doc, the editor offers "Also update the Google Doc in
  your Drive" (on by default). Save makes the Pantara version first, then writes the Doc through `connectors.writeDoc` with the
  revision read when the editor opened (`app/_actions/piece-edit.ts` composes the two; neither module imports the other). A Doc that
  refuses (changed meanwhile, formatting the editor cannot keep, Google not connected) leaves the version standing and says which part
  failed, with a link to the Doc. Save pressed before the copy is found waits for it; a copy that could not be checked says so beside
  Save; an update Google did not confirm says "open it to check"; the piece's title keeps the style the Doc opens with (a Title in a Doc made from a
  Word file, a Heading 1 in one made from text).
