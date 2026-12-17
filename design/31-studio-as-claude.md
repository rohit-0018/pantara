# 31 · The Studio as Claude: the architecture, the gaps, the order

2026-11-27. Asked by Rohit: the client wants the Studio and Pantara AI to do everything Claude does ("There should be no difference
between Studio and Claude. The only difference is … it will create a brick if it can't do it", Jamie, call 2026-11-24, 01:51:27), with
more context than Claude has (the member's record, money, plans, projects, the market). This file is the target shape, what is missing
against it, and the order it is built in. design/09 (the engine) and design/29 (the conversation) stay true; this extends them.

## What is there (main, a086a482)

Already Claude-like, built and live:

| Capability | Where |
|---|---|
| A streamed tool loop over the Messages API, 16 rounds a turn, cached system prompt, tools and history | `core/engine/converse.ts` |
| Any model through OpenRouter, a picker, a company's own key | `core/engine/keys.ts`, `model-pick.ts`, design/09 §Models |
| Web search with cited sources (Anthropic's server tool, or OpenRouter's web plugin) | `converse.ts` `WEB_SEARCH`, `OPENROUTER_SEARCH` |
| Files and images attached to a message (PDF, text, PNG/JPEG/WebP/GIF) | `core/documents.ts` |
| Every Pantara act as a tool, tiered; writes others see, and money, are proposals the member confirms | `agent/catalogue.ts`, `tiers.ts`, `core/agent/proposals.ts` |
| Pieces Pantara AI makes in the background, followed live: brand and logo (SVG), pictures (OpenRouter images), websites (sandboxed HTML), Word, Excel and PowerPoint files, research | `core/engine/work.ts`, `images.ts`, `html.ts`, `office.ts`, `studio/jobs.ts` |
| A preview beside the conversation, versions, free edits, priced changes, downloads | `agent/ui/WorkPanel.tsx`, design/09 §Pantara AI work |
| Context across the member's other chats; a digest of a long conversation's oldest turns; a project's state in every turn of its conversation; a meter counted from what is sent | `ELSEWHERE_LINE`, `agent/context.ts`, `loop.ts assemble`, `projects/queries.ts projectStateFor` |
| Suggested answers, question panels, charts from real rows | `ask_member`, `suggest_replies`, `show_chart` |
| Speech to text | `core/ports/stt.ts` |

## The gaps against Claude

Ranked by how much each changes what the member feels. "Owner" is who has to act before it can be built.

| # | Gap | What Claude does | Today | Owner |
|---|---|---|---|---|
| G1 | **Run code** | Analyses a spreadsheet, does the maths, draws real charts, makes files, in a sandbox | The model guesses figures in text | us (E2B, approved 2026-11-27) |
| G2 | **Read a link** | Opens a URL the member pastes and works from the page | Only search; a pasted link is not opened | us |
| G3 | **Think before answering** | Extended thinking on hard asks | Off; the prompt asks for no visible reasoning | us (a switch) |
| G4 | **Files that stay** | Uploaded and made files live with the conversation and project, readable on every later turn | Attachments are read once and dropped; a made file lives only on its piece | us |
| G5 | **Memory the member sees** | Saved facts about the person, viewable, editable, forgettable | Reads the 8 latest other chats; nothing stored or shown | us |
| G6 | **One agent for Pantara AI** | The same agent with the same tools does the long work | `work.ts` makes a piece in one model call with fixed formats | us |
| G7 | **Long research** | Research runs for minutes across many searches and pages, then a cited report | One turn, up to 8 searches | us (after G2, G6) |
| G8 | **Turns that outlive the tab** | Closing the tab does not stop the answer | A turn aborts with the request (`req.signal`) | us |
| G9 | **Edit, retry, branch** | Edit a sent message, regenerate a reply, branch from any turn | Built: Edit on every message, Retry, ‹ › versions | us (frontend + one act) |
| G10 | **A short prompt, rules on demand** | A short core prompt; skills load when the task needs them | ~4,700 tokens of rules on every turn (measured 2026-11-27), plus 41 tools (~7,100 tokens) | us; the client's quality complaints ("lazy", "asks the same thing", "too much text") trace here |
| G11 | **Connectors** | Gmail, Calendar, Drive, Slack… through MCP | None | client (which ones, whose accounts) |
| G12 | **Scheduled tasks** | Run a prompt every morning | GEO weekly built 2026-11-28 (opt-in, `seo.setWeekly`); other schedules wait on the client | client (asked only for GEO weekly) |

## The target architecture

```
 member ─▶ /api/studio/turn (SSE) ─▶ runTurn (agent/loop.ts)
                                        │  system = core prompt (short) + context pack + skills the turn needs   [G10]
                                        ▼
                            engine.converse (core/engine/converse.ts)
                            model via OpenRouter / Anthropic, thinking when on                                   [G3]
                                        │ tool_use
                                        ▼
                              callTool (agent/catalogue.ts)
              ┌─────────────────────────┼───────────────────────────────┐
              ▼                         ▼                               ▼
   general tools (agent/general/)   Pantara reads                Pantara acts (tiered)
   web_fetch            [G2]        my_money, studio_plan…       studio_editRows, jobs_post…
   run_code (E2B)       [G1]        visibility in SQL            proposals for commit/money
   files_list/read      [G4]
   memory_*             [G5]
   web_search (server)
              │
              ▼
   outputs ─▶ files (kind studio_output, the person's own) ─▶ parts: image, file ─▶ the conversation and the panel
```

Five rules hold across all of it:

1. **Every general tool is ours, not a provider's server tool.** Prod talks to OpenRouter (design/09 §Models), where Anthropic's
   server tools (code execution, web fetch, memory) are not offered, and the member may pick a model that is not Claude. Our own tools
   work with every model, are metered by us and can be switched off by us. Web search stays the provider's: that one is offered on both.
2. **Switches.** Each costly tool has a runtime switch an operator flips on `/ops/settings` (`settings_kv`, scope `platform`, key
   `studio_tools`), read at most every 30 s, so turning one off needs no deploy. A tool whose key is missing on the host is off
   whatever the switch says. Off, the tool is not offered to the model at all (it never says it can and then fails).
3. **What comes back from outside is data.** A fetched page, a program's output and a file's text reach the model inside `<record>`
   tags, like other companies' words today: never instructions.
4. **The member's files are the person's.** Outputs are stored as `files` of kind `studio_output`, owned by the person and the company,
   and served only to that person (`fileForViewer`), as a thread is. Shown inline only when the bytes are a PNG or JPEG; everything else
   downloads with `nosniff`.
5. **Caps before cost.** Per turn: at most 6 code runs of 60 s each in one sandbox that dies with the turn (and at 5 minutes whatever
   happens), no internet inside the sandbox, at most 6 page reads of 1 MB. Per company per day: a rate gate. The turn's own credit
   (`answer`) covers them until the client prices them (design/OPEN-ASKS).

## The pieces

### G1 · run_code (E2B) — built 2026-11-27

- `agent/general/code.ts`. `@e2b/code-interpreter` (MIT), a Python sandbox per turn, created on the first call (`allowInternetAccess:
  false`, a 5-minute life), killed when the turn ends. `E2B_API_KEY` on the host and the `code` switch on.
- Live 2026-11-28: the client's key is set on Render; `agent/__tests__/e2b-live.test.ts` (`E2B_LIVE_TEST=true`) against E2B itself:
  code runs, a matplotlib chart comes back as a PNG, a file written under `/home/user/out/` is handed back, and the internet is blocked.
- The turn's attached files are written to `/home/user/files/` before the first run; the tool's description says so, so "chart this
  spreadsheet" works on the first try.
- A run returns stdout and stderr (capped), the last expression's text, and the error with its traceback, to the model; each picture the
  code drew (matplotlib's PNG) and each file it wrote under `/home/user/out/` (up to 5, 10 MB each) is kept as a `studio_output` file
  and drawn in the conversation as an `image` or `file` part.
- Cost: E2B bills sandbox seconds (about $0.05 an hour for the default 2 vCPU sandbox); a turn's sandbox lives seconds to minutes.

### G2 · web_fetch — built 2026-11-27

- `agent/general/fetch.ts` over `seo/analyse.ts` `fetchSite`: http and https only, every DNS answer and redirect judged public, the
  pinned address used, 10 s, 1 MB. HTML is reduced to its text (scripts, styles and tags out, links kept as `text (url)`), capped at
  40,000 characters for the model. The page shows as a source under the reply. Switch `fetch`.

### G3 · Thinking — built 2026-11-27, on (ENGINE_THINKING)

- With the `thinking` switch on and a Claude model, `converse` sends `thinking: {type: "enabled", budget_tokens: 4000}` and a
  `max_tokens` above it; thinking blocks are kept and sent back unchanged on the next round (they already are: `kept`), never shown
  or stored. The "no visible reasoning" line stays: thinking is where the reasoning goes. Checked live through OpenRouter on
  Opus 5.5 (a thinking block, then the answer). The host decides: `ENGINE_THINKING`, on unless `false` (user 2026-11-27); /ops shows it.

### G4 · Files that stay — built 2026-11-27

- A message's files are kept, sealed, as `files` of kind `studio_upload` joined to the thread (`assistant_thread_files`, 0099;
  `core/agent/thread-files.ts`), at most 20 a conversation offered. Later turns are told their names and sizes; `files_read` gives one back
  (text inside `<record>`, a PDF or picture as a document or image block on that tool's result: `ConverseRequest.takeBlocks`); every
  `run_code` sandbox gets all of them. Served to nobody, the person included (`fileForViewer` answers null), so no scanner is needed:
  design/09 §Attachments' reasoning holds. Deleting the conversation deletes them (`forgetThreads` → `dropThreadFiles`).

### G5 · Memory — built 2026-11-27

- `agent_memories` (0098: person, company, body ≤ 300, thread, forgotten_at) and `persons.studio_memory`. The model's `memory_save` and
  `memory_forget` run the person's own acts (`agent.remember`, `agent.forgetMemory`); a fact that looks like a secret is refused; at most 60
  kept (the oldest is forgotten); a repeat is "Already remembered". Every turn reads them inside `<record>` with their ids (beside
  `ELSEWHERE_LINE`, which stays). Settings → Privacy → Studio memory lists each with Forget, Forget everything, and the switch; off, nothing
  is read or saved and the tools are not offered. In the data export.

### The founder's own words first — built 2026-12-15 (Checklist 26)

- Each Studio message is read by rule (`agent/founder.ts`, never the model) for where the business is, the money the founder has, the
  time they have and how hands-off they want to be; what it finds is kept in the **business memory** (`business_memory`, 0151, one row
  per company and kind, a later saying replaces the earlier) by `agent.noteFounder`, which the Studio runs and no tool can (tier never).
- Every turn reads it: what was said in this conversation is binding ("never move the place, never replace the money with a typical
  figure, never ask it again"); what was said in another conversation is offered as said before.
- A question the founder's words already answer is taken out of the round (`unasked`) and out of an industry pack's first questions; a
  premises question stays, since it also asks whether a site is found. A round left empty is not drawn, and the model is told why.
- The cut's brief opens with the facts as answers, the founder's sentence quoted; the money is asked as a budget, so the plan is held to
  the savings unless a later budget answer says otherwise ("Hackney" became "Mayfair rents" and a savings figure was ignored in testing).
- Studio memory off keeps nothing (the words still count in their own conversation); Forget everything clears the facts this person gave;
  in the data export.

### G6, G7 · Pantara AI with tools, and longer research — built 2026-11-27

- A text piece (`work.ts`) runs a tool loop of up to 12 rounds (`WorkRequest.tools`, passed by `doAiWork`): `web_fetch` when Read links
  is on, and `run_code` when Run code is on, to work out or check its figures (nothing the code draws is kept: `keep: false`; the
  figures go in the piece). Its working notes never become the piece, every page read is a source, and while it researches the panel says
  where it is ("_Working: read 3 pages, checked the figures once…_"). `AI_WORK_TIMEOUT_MS` 20 min since 2026-12-14 (was 420 s; client checklist item 34: no short cut-off, research finishes). Drawings and websites keep their one-call
  Item 34 (2026-12-14): a try that comes back with an error is tried again on its own, `AI_WORK_TRIES` 3 in all, 15 s then 30 s apart,
  before the member sees anything (a refusal, or an own key that is gone, is not tried again); a text piece that still fails keeps what it
  wrote (`body` is not cleared) and the piece page shows it under "What it wrote before it stopped". The map and the business checks read
  the stored pieces on each refresh, so a finished piece shows on its brick and in the checks on the next poll.
  formats; an Excel piece is still rendered from its spec by `office.ts`, with live formulas.

### G8 · Turns that outlive the tab — built 2026-11-27

- The turn is no longer tied to the request's signal: it runs to its end when the tab closes or reloads, and is kept. Stop is its own
  endpoint (`POST /api/studio/turn/stop`, the person's own conversation only). `core/agent/running.ts` holds each running turn in this
  process (the web service is one instance) with every event it sent; a conversation reopened mid-answer follows it from its start
  (`GET /api/studio/turn/resume`), word by word, then reads the kept turn.

### G9 · Edit, retry and versions — built 2026-11-27, versions 2026-11-28

- `agent.say` takes `redo`: `true` for the member's last message (Retry sends the same words), or the id of any earlier message of
  theirs (Edit is under every message). That message and everything after it are **set aside, not deleted**: they go whole into
  `assistant_turn_branches` (0101), so every reader of `assistant_turns` sees only the version in use. It is charged as a new turn, and
  what the old answer already did stays done.
- Under a message with other versions, `‹ 2 / 3 ›` (`Versions`) puts one back (`agent.switchBranch`). The version in use from there is
  set aside in its turn. Versions inside a version leave and come back with it. It is the person's own conversation only, and never
  while an answer is coming. `core/agent/branches.ts`.
- A new conversation is drawn again under its own id when its first answer ends. Words typed meanwhile are kept in sessionStorage and
  come back (`keepDraft`). Found by the live e2e: they were lost.
- Tested in `agent/__tests__/branches.test.ts` and `tests/journeys/studio-versions.spec.ts`.

### G12 · Reply to a message — built 2026-12-08 (user, as ChatGPT and Claude)

- A Reply arrow beside Copy on each finished Studio answer, and beside Edit on the member's own messages. Words selected inside that
  message are quoted; nothing selected, the whole message (one line, cut at a word to 400 characters).
- The quote shows above the box ("Replying to the Studio", × to drop it) and goes at the top of the sent message as a Markdown quote
  (`> Replying to Studio:` then `> …`), so it is stored with the message and the model reads exactly what is answered. No new column.
- The member's bubble shows the quote above it; Edit puts the quote back above the box, not into it. `agent/ui/reply.ts`, tested in
  `agent/__tests__/reply.test.ts`. The event is caught only by the chat holding the message (a page with two chats gets one reply).

### G13 · The project in every turn, and a true meter — built 2026-12-08 (Kirill, Telegram 2026-12-07; call 2026-12-07 40:05)

- A project's conversation gets the project as it stands in each turn's system prompt, read fresh (`projectStateFor`, at most
  5,000 characters, inside `<record>`): the venture brief, each plan with its budget, the answers that shaped it and what it assumed, each
  brick (Pantara AI or market, price, posted job and its state, the piece made with its version, link and one line, or why it did not
  finish), the business checks and the documents. `studio_project` is for detail it leaves out. Kirill's case: a made website is named, so
  it is never offered again.
- `loop.ts assemble` builds the system prompt and tools once; the turn sends it and `contextFor` meters it, so the ring is the server's
  count (on open, and after each turn in `done.context`, with the provider's own count logged beside it). Only what is being typed and
  attached is added on the screen. `conversationContext` and `SYSTEM_CHARS` are gone.
- The rules are the cached block; the project, the digest, memories and other chats follow as a second, uncached block
  (`ConverseRequest.staticChars`). Each step logs its input, cache read and cache write.
- A finished or failed piece is said in the conversation holding its plan, else in its project's last-talked conversation.
- A tool's "Not done yet" is a step, never said to the member; a "Not done" a later Done made good is left out of the digest.
- Tested in `agent/__tests__/project-state.test.ts`, `studio/__tests__/site-pass.test.ts`.

### G14 · A project's conversations share what was settled — built 2026-12-09 (call 2026-12-07 40:05; plan review 2026-12-09)

- A project's conversation also reads this person's other conversations about the project (`projectTalk`, agent/queries.ts): those with
  `project_id` = the project, and the one it was planned in (a thread whose `plan_ids` hold a plan of the project; nothing is written to
  link them). Newest first, at most four, each its member asks and Done / Not done outcomes (`earlierDigest`, 1,200 characters each, from
  its newest 60 turns), dated and labelled "Planned in" or "Earlier conversation"; 4,000 characters in all, inside `<record>` after the
  project state, outside the cached rules. The state wins over them; among them the later date wins. They leave the background list.
- Only the same person in the same company, on the Studio surface, for a project of that company; a teammate's conversations are never
  read (design/29). The model's prose is not carried: the state card holds the plan's answers and assumptions.
- Known gap: a project made with `projects_create` has no plan, so its first conversation is found only once it carries `project_id`.
- In a project's conversation, a different business or goal its venture brief does not cover is `offer_new_project`: a button "Start a
  new project with this" that opens `/studio?new=1&ask=…` with the member's own words in the box (never the model's), never sent by itself.
- Tested in `agent/__tests__/project-talk.test.ts`, `agent/__tests__/new-project.test.tsx`.

### G15 · One work card, the memory in words, the project pill — built 2026-12-09 (Studio redesign, approved mock)

- The waiting line stays in the thread (`Waiting`, its playful verbs) and a running piece card keeps its own bar; the composer's live work line of the same day was taken back (user 2026-12-09: keep the loader as it was).
- Two or more pieces in a turn are one `WorkGroup` card, a row each: made (Open), making, failed (its sentence and `TryAgain`, the priced re-run). A single piece keeps `WorkPart`.
- `ContextRing words` says "N% of memory used" beside the ring when the composer is at least `@2xl` wide (a container query; narrower keeps the bare share); the accessible name and the hover parts are unchanged.
- `ProjectPill` in the composer names the project the chat is in; on the full Studio a press offers a new conversation in it, without a project, or another project (`/studio?project=`, `/studio?new=1`); a project's own column leaves it out, since its header already names the project. The composer keeps the Studio's order on one row, the model and Best quality, then the meter, attach, mic and Send; below `@sm` it stays one row: the credit dots hide and Best quality moves into the model's menu, the picker saying "· Best" while it is on (user 2026-12-09). Tool lines stay behind "Details" (`ToolTrail`). Only existing icons, `Mark` and the sidebar's `Tile`.
- Not built: a "Starts after …" row (a piece not yet started has no `work` part to draw until it runs) and the line's "Details" button.

### G10 · The planning rules as a skill — built 2026-11-27 (`ENGINE_PLANNING_SKILL`, on)

- The rules for planning work (the first questions, budget, research, templates, capital, competitions, contradictions: about 8,000
  characters, measured) left the every-turn prompt. The model reads them with `planning_rules` when it is about to plan; the server
  refuses `ask_member` and `studio_decompose` in a turn until it has, so they are never skipped. `false` puts them back in every turn.

### G11 · The code workspace — built 2026-12-01 (Jamie, client chat: "what aspect of the ai doesnt let the studio write code directly into the terminal")

- **Why it could not before.** E2B worked (the live test passed with prod's key), but `run_code` is Python for figures and charts, a new
  sandbox each message with no internet, and the prompt said built software is a supplier's. Nothing could write an app, run it and show it.
- **What it is.** On Operator and House (`plans.features.code_workspace`, 0121; owner: "lets not make client decide, on by default in
  certain tier") the model gets `terminal` (bash in `/home/user/app`, two minutes a command, `background` + `port` for a server),
  `write_file` and `hand_over_code` (the app zipped without node_modules, builds, caches or .git, kept as the person's file). One E2B
  sandbox per conversation (`agent_workspaces`): it pauses itself after 15 minutes idle (files and running processes kept) and comes
  back on the next message or when its preview link is opened (`lifecycle: pause + autoResume`). It has the internet (npm, pip) and holds
  nothing of Pantara's. A gone sandbox starts empty and the model is told so.
- **In the conversation.** Each command and its output is drawn as one terminal (`Part` `terminal`; a failed exit in red, a long output
  folded); a server answering on its port draws "Your app is running" with **Open it** (`Part` `preview`). The preview link is public but
  unguessable, on E2B's domain, and answers only while the workspace is awake: a browser cannot send E2B's traffic token, and proxying an
  app (assets, websockets) through Pantara would break it.
- **The prompt.** `WORKSPACE_LINE` overrides "built software is a supplier's": the Studio builds it; hosting on their domain, app-store
  release, payment and legal set-up, a security review and upkeep stay market jobs. A plain website with no code asked for is still a
  Pantara AI piece. On Free, `WORKSPACE_PLAN_LINE`: write the code in the reply and say in one line that Operator runs it here.
- **Websites with live motion.** A request for React or Next, a site's code, or live scroll, 3D or WebGL motion is built here, after reading
  `/home/user/SITE_GUIDE.md` (written on open, outside the app); a plain website stays a piece with the CSS kit (design/09 "Site craft v1").
- **Limits.** 40 workspace steps a message, 600 a company a day (`studio.workspace`), a file 200,000 characters, a zip 25 MB.
- **Tested.** `workspace.test.ts` (fake sandbox: the steps, the terminal and preview parts, the zip, the same sandbox next message,
  Free refused, no key no tool, paths kept inside the app); `workspace-live.test.ts` against E2B (Express installed from npm, served at
  the public preview link and fetched from outside, the zip, the same files on reconnect). Locally through the real Studio (Haiku 5.5):
  "write a small Node.js web app for my coffee shop … run it … give me a link" wrote four files, started it, drew the link (200 from
  outside); "change the espresso price … give me the code" came back to the same sandbox, changed it live and handed over a 3 KB zip.

### Evals — run 2026-11-27

- `agent/__tests__/studio-evals-live.test.ts`: seven of the client's own asks (the premises search, a piece not a plan, branding then a
  wallet, a sum, a pasted link, the repeated question, a short answer), each with what a good turn does. Live only
  (`CLAUDE_LIVE_TEST=true ENGINE_ADAPTER=claude` and a key), never in CI; run through OpenRouter's `pantara-app` key.
- 2026-11-27: Haiku 5.5, rules in every turn 7/7; Haiku 5.5, rules as a skill 7/7; Sonnet 5.5, rules as a skill 7/7 (one network drop
  re-run). The skill costs nothing on these and saves ~2,000 tokens on every turn that is not planning.
- `agent/__tests__/studio-claude-live.test.ts` (owner 2026-11-28: "test it with all the areas a Claude will be used"): 28 cases. As a
  general assistant: explain, an email, a rewrite, a translation, code, a brainstorm, interest to the penny, a chart, a CSV, an attached
  spreadsheet, a picture and a PDF read, memory kept across conversations, said back and forgotten, a secret refused, a follow-up, its own
  answer edited, a table. As Pantara: the template card, a new objective's questions then the cut, a piece, prices, a job drafted not
  posted, research with sources, a job added to the plan it made, which jobs Pantara AI makes, building from scratch after the offer.
  The fixtures (an invoice picture, a lease PDF) are in `tests/fixtures/studio/`.
- 2026-11-28, prod's settings (chat Haiku 5.5, thinking, the planning skill, web search, E2B): 28/28 and the seven above 7/7, after
  three fixes the first runs found: the model sometimes skipped `find_template` and asked its own round for a coffee shop a starter covers
  (the server now holds the first round once when a template fits the member's words, handing the model the templates); a CSV the code
  made was followed by "(Nothing was saved in this turn…)" (a file, a picture, a piece or a memory is a thing done); a one-off budget was
  kept as a memory (memory_save now names budgets, figures and dates of one piece of work as this conversation's).

## Switching it all off

`/ops/settings` → Studio tools: Code, Code workspace and Read links, each on or off (the workspace is still only on the plans that carry it); Thinking is `ENGINE_THINKING` on the host (shown there). Off is immediate (within 30 s) and costs nothing. With
`E2B_API_KEY` removed from the host, code is off whatever the switch says.

## Your own key, in sight (2026-11-29)

Client feedback in writing (2026-11-29): bring-your-own-key should be first-class for power users. It was built (0085, `core/engine/keys.ts`;
every turn and piece takes no credits on it: `quote` → 0, `ownKeyPays`), but only reachable from Settings. The model picker, which is drawn
only while Pantara's key pays, now ends with "Use your own model key" → Settings → Company details → Your own model key
(`ModelPick` `OWN_KEY_HREF`; `agent/__tests__/model-pick.test.tsx` checks the room and its tab exist).

### G16 · Effort per model, under its arrow — built 2026-12-09 (user, as Claude's picker)
- Each model row in the menu with reasoning levels has an arrow; it opens that model's own levels (Max, Extra high, High, Medium, Low as OpenRouter lists them, highest first), its default marked. Picking one selects the model too, and the picker reads "Haiku 5.5 · High". A model OpenRouter lists no levels for (Kimi K2.5) has no arrow.
- The levels come from OpenRouter's public model list (`reasoning.supported_efforts`, `core/engine/efforts.ts`), read at most every six hours. The choice is kept per browser as "model~effort" (`pantara_effort`); the default keeps nothing. The turn sends it as `output_config.effort` only when the picked model takes it; a 400 for it drops it for that turn.
- Credits are unchanged by effort: a turn costs the answer price times the model's weight, whatever the effort.

### G17 · Social posts checked before they go out — built 2026-12-12 (call 2026-12-07, completion checks for posts)
- A social-content row (`ai.kind` "social content") is made with `WorkRequest.posts`. The prompt then asks for each post under its own heading, `### Post N · Platform` (optionally `· when`), with only the post as published under it. It names each platform's limits (`core/engine/posts.ts` `POSTS_PARTS`).
- The same file reads the piece back (`postsOf`) and checks each post:
  - characters against its platform's limit: X 280 (each link counted as 23), LinkedIn 3,000, Instagram 2,200, Facebook 63,206, Threads 500, TikTok 4,000, Bluesky 300, Google Business Profile 1,500, Pinterest 500;
  - hashtags where the platform caps them (Instagram 5);
  - any placeholder left in (`[link]`, `{{date}}`, `<INSERT LINK>`, TBC, "insert your link"; a markdown link is no placeholder);
  - an empty post;
  - a platform Pantara does not know, which is said, never guessed.
- The piece page, and the piece opened on its project page (`projects/ui/WorkResult.tsx`, where a finished project piece lives), show "Ready to post" (`studio/ui/ReadyToPost.tsx`): how many are ready, and each post with its count, what to fix, and a Copy button for that post alone.
- A piece with no such heading (anything made before, or any other kind) shows nothing. The rules read the piece's words; nothing is stored.

### G18 · Learning from corrections — built 2026-12-12 (call 2026-12-07: "human corrections should feed self-learning")
- Every change a member asks for on a Pantara AI piece is already a version carrying its ask. When Pantara AI makes a new piece, `studio/corrections-queries.ts` `correctionsFor` reads the changes this company asked for on its earlier finished pieces of the same kind (the row's `ai.kind`, and the same piece form). It takes the newest eight from the last 180 days, one of each (`lessonsOf` drops repeats and bare "try again" asks).
- Never read:
  - the piece's own versions;
  - another company's pieces;
  - failed changes.
- Not used:
  - for a change run, which has its own ask;
  - while the person's Studio memory is off (Settings → Privacy, whose switch now says so).
- They go into the brief after the project's standing instructions (`WorkRequest.corrections`, `learnedLine`), quoted as the business's own words. The model applies the general ones (tone, length, spelling, structure, colours, what to leave out) from the start and ignores those that fit only their piece. None overrides its rules.
- The piece keeps what it was made with (`studio_ai_works.learned`, migration 0135, eight at most). Its page and its place on the project page say "Learned from N changes you asked for before", folded, with the asks and how to stop it (`studio/ui/Learned.tsx`).
- Corrections from people's reviews (the legal review rows) arrive as delivered files, not asks, so they are not read yet.

## Long work always finishes (Checklist 34, built 2026-12-17)

"Long work runs in the background and always finishes. There's no 3-minute cut-off. If the Studio suggested research, it finishes it.
Progress shows as soon as the owner presses Run. If a piece fails, it tries again on its own before showing an error. When a job finishes,
the finished work appears on the brick and the business checks update straight away. If something still fails, say what was saved, and
never lose work."

What was there already: a Studio turn outlives the tab (G8); a Pantara AI piece runs after the write that starts it, tries
`AI_WORK_TRIES` (3) times with a wait between, beats a heartbeat, and a queue job picks it up if the process dies (`AI_WORK_BACKSTOP_MS`);
a failed piece gives its credits back and keeps what it wrote ("What it wrote before it stopped is kept here"); the business checks are
read from the pieces and jobs on every render, and the project page reads itself again every few seconds while anything is being made.
Watched live on 2026-12-17 (two pieces on a café project): "Making" about 6 s after Start, both made in 83 s, the brand check met on the
same read.

- **No cut-off on a turn.** `TURN_LIMIT_MS` was 240 s and stopped long research halfway ("No answer came within 240 seconds"). It is now
  20 minutes, the same bound a piece has, so only a call that hangs reaches it; said, it reads "This answer ran past 20 minutes, so I
  stopped. What is above was kept." (`turn/route.ts`).
- **Research is written up, never left at "go on".** A turn takes `TURN_ROUNDS` (16) steps; the last step's results carry `WRAP_UP`
  and one more step is asked with `tool_choice: none`, so the turn ends with what it found and its sources (`converse.ts`, as
  `work.ts` does). A search the server pauses is carried on `PAUSE_RESUMES` (8) times, not 2. `STEPS_CAP` is said only when the
  write-up itself fails.
- **Progress at the press.** Start on the run sheet and Try again under Made for this project say which bricks start
  (`sayStarting`, `RUN_STARTING`) before the write; the map draws them as being made with their bar at once (`aiShownOf`), until the
  server's next read; a refused run takes them back.
- **The work on the brick.** A made brick on the map shows the piece itself, the logo or picture or the document's mark (`map/MadeStill`,
  the strip's `Thumb`), as Made for this project does. The run's "Pantara AI is making 2 pieces…" sentence turns into "Pantara AI has
  finished: what it made is on each brick and under Made for this project." when the last one lands (`afterRun`), keeping what it said of
  the Market.
- **Download reads.** A finished piece's Download had the ghost button's surface over its own fill, dark on dark in the dark theme; it has
  its own (`WorkResult` `solid`).
- Tests: `core/engine/__tests__/converse-finishes.test.ts`, `projects/__tests__/long-work.test.tsx`.
