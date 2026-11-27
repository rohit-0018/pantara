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
| Context across the member's other chats; a digest of a long conversation's oldest turns | `ELSEWHERE_LINE`, `agent/context.ts` |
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
| G9 | **Edit, retry, branch** | Edit a sent message, regenerate a reply, branch from any turn | Not there | us (frontend + one act) |
| G10 | **A short prompt, rules on demand** | A short core prompt; skills load when the task needs them | ~4,700 tokens of rules on every turn (measured 2026-11-27), plus 41 tools (~7,100 tokens) | us; the client's quality complaints ("lazy", "asks the same thing", "too much text") trace here |
| G11 | **Connectors** | Gmail, Calendar, Drive, Slack… through MCP | None | client (which ones, whose accounts) |
| G12 | **Scheduled tasks** | Run a prompt every morning | None | client (asked only for GEO weekly) |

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

### G3 · Thinking — built 2026-11-27, off by default

- With the `thinking` switch on and a Claude model, `converse` sends `thinking: {type: "enabled", budget_tokens: 4000}` and a
  `max_tokens` above it; thinking blocks are kept and sent back unchanged on the next round (they already are: `kept`), never shown
  or stored. The "no visible reasoning" line stays: thinking is where the reasoning goes. Off by default until a live check through
  OpenRouter.

### G4 · Files that stay (next)

- Attachments kept as `studio_output`-like `studio_upload` files on the thread (`assistant_turns.files`), sealed at rest; `files_list` and
  `files_read` tools; every later turn's `run_code` sandbox gets them. Changes design/09 §Attachments ("nothing is kept"): needs the
  virus scan on (OPEN-ASKS #5) because a kept file can be downloaded again.

### G5 · Memory (next)

- `agent_memories` (person, company, text, source turn, created, forgotten). Tools `memory_save` (draft tier: the member's words as
  intent) and `memory_forget`; the active memories ride in the system prompt instead of `ELSEWHERE_LINE`'s raw list. Settings → Studio
  memory lists them with Forget. Off for a person who turns it off.

### G6, G7 · One agent for Pantara AI, and long research (after G4)

- `doAiWork` runs `converse` with the general tools (fetch, code, files, search) and the piece's format as a skill, instead of one call;
  the made file is whatever the agent wrote to `/out` (a real .xlsx from openpyxl with formulas, checked by running it). Research
  becomes a piece kind with a minutes-long budget and a progress line per step.

### G8 · Turns that outlive the tab (after G6)

- The turn runs as a job; its events go to `agent_turn_events`; the SSE route reads them, so a reload resumes the stream and Stop is an
  act. Needed before G7.

### G9 · Edit, retry, branch; G10 · a short prompt with skills

- G9: `agent.retryTurn` (the last assistant turn is replaced; credits as a new turn), edit = retry with new words; branching later.
- G10: the core prompt keeps the persona, the tiers, the data rule and the format; the planning rules (budget, capital, competition,
  standard pieces, research, templates, price asks) move into a `planning` skill loaded only when the turn is about a new objective or a
  plan; the eval set below proves it does not get worse.

### Evals (with G10)

- `tests/evals/studio/*.json`: the client's own failing asks from the calls (the premises search, "zero bricks by Pantara AI", the
  branding-then-wallet message, the repeated question), each with what a good turn does. Run live with `CLAUDE_LIVE_TEST=true`, never in CI.

## Switching it all off

`/ops/settings` → Studio tools: Code, Read links, Thinking, each on or off. Off is immediate (within 30 s) and costs nothing. With
`E2B_API_KEY` removed from the host, code is off whatever the switch says.
