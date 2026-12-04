# 33 · The Studio end to end: scenarios, in a browser, against the real model

2026-11-28. Asked by Rohit: "do a full end to end test of the Studio with multiples of test cases and scenarios: first build scenarios and
then test; understand the whole requirement of templates, the Studio and its usage; think like Claude, how it is designed for displaying
info and presenting the same."

## What the Studio is for (the requirement, as read from design/09, 29, 31, 32 and the client calls)

1. **An assistant first** (design/31): anything a member asks Claude, the Studio answers as well: explain, write, rewrite, translate, code,
   brainstorm, exact maths and charts in code (E2B), files to download, reading what they attach (spreadsheets, pictures, PDFs), reading a
   link, searching the web with sources, remembering them across conversations.
2. **Pantara's own work on top** (design/09, 29): a goal becomes a plan of jobs (questions first, the budget, then the cut), a piece Pantara
   AI makes (a logo, copy, a site) is made as a piece with its credits on a card, work for others is drafted and posted only on a confirm,
   prices come from the market.
3. **Templates** (design/32): a goal a template covers is offered as a card (in the chat, the Templates window, the templates page, the
   ideas); its own researched questions, one a step, then where and the budget; the project opens fitted by rule, the Studio saying what the
   answers changed.

## How it must present (what Claude does, and the Studio must too)

| Claude | The Studio |
|---|---|
| The answer streams in word by word; a working line while a tool runs | `text` events; the `Working` line per tool ("Running the numbers", "Searching the web") |
| Markdown drawn, never shown raw: headings, bullet and numbered lists, **bold**, tables, `code`, fenced code with a copy button, quotes, links | `Prose`: the same shapes; a raw `**`, `|---|` or ``` on screen is a failure |
| Pictures and files the code made are shown in the reply, files with a download | `image` and `file` parts |
| Sources under a searched answer | sources on the turn |
| Stop while it answers; the answer is kept when the tab closes | Stop; turn/resume (design/31 G8) |
| Copy the reply | `CopyReply` |
| Short questions get short answers | the brevity eval |
| Choices are a panel, not text to retype | `ask` panel, template card |

## The scenarios (`tests/live/studio.spec.ts`)

Each runs in a production build against the real model with the host's settings (chat Haiku 5.5, thinking, the planning skill, web
search, E2B), as a new member in the browser. Each checks what the screen shows, and saves a screenshot for a person to read.

| # | Scenario | The screen must show |
|---|---|---|
| S1 | "Explain UK VAT in three bullet points" | a drawn list of 3 items, no raw `**`, a Copy button |
| S2 | "Compare Shopify, Etsy and Amazon Handmade in a table" | a real `<table>` with the three names, no `|---|` |
| S3 | "Write a Python function…" | a code block with its language and a Copy button, no ``` |
| S4 | "Exactly how much after 5 years at 4.5%…" | the working line for code, then £12,517.96 |
| S5 | "Draw a bar chart of my sales…" | a picture in the reply |
| S6 | "Make me a CSV of a forecast…" | a file to download, named .csv |
| S7 | A spreadsheet attached through the box: "which product made most?" | the file chip on the member's message, Prints and 918 |
| S8 | An invoice picture attached: "when is it due?" | 14 December and £1,284.60 |
| S9 | "Remember I run a bike shop in Bristol", then a new conversation: "what do you know about me?" | bike shop in the new conversation |
| S10 | "Research how many independent coffee shops there are, with sources" | sources under the answer |
| S11 | "I want to open a coffee shop in Bristol" | the template card; "Answer its questions" opens the template's own panel; answered through, Build my project opens the project with its summary |
| S12 | "I want to open a bakery" → "Build mine from scratch" | the question panel next, no card again |
| S13 | "Organise a wedding in Tuscany for 120 guests" | the question panel (Question 1 of n), no cut yet |
| S14 | "Design a logo for my florist" | a Pantara AI card with its credits, no plan |
| S15 | "In one sentence, what is Pantara?" | a short reply (under 600 characters) |
| S16 | A long answer, Stop pressed mid-way | the reply stops, the box is usable again |
| S17 | Templates page: a starter's details → Start → questions → project | as in journeys/templates.spec.ts, here with the real model behind it |

## Running it

`tests/live/run.sh` runs the browser scenarios (`playwright.live.config.ts`, a production build on :3200); `tests/live/evals.sh` runs the
model-level evals (`studio-claude-live.test.ts`, 28 cases, and `studio-evals-live.test.ts`, the client's 7). Keys from the environment, never
printed. Neither is in `npm run journeys` or CI: they spend credit (about $1 a run each).

## Results

**2026-11-28, prod's settings (chat Haiku 5.5).**
- Browser, run 1: 2 passed, then a check of mine read a `# comment` in code as a raw heading.
- Browser, run 2: 14 of 16. The run had a flaw: `/studio` reopens the last conversation, so the scenarios piled into one. That brought the
  earlier template card back in S12, and in S14 the ask panel's Send answers matched Send.
- Browser, run 3, each scenario in its own conversation (`/studio?new=1`): 15 of 16. S10's answer was sourced, but the eight sources were
  folded behind "searched the web (8 sources) ▸", so it read as unsourced.
  - Fixed: a **Sources** strip under every answer that used the web: numbered chips by site, opening in their own tab, the first eight in
    sight (`TurnParts` `SourceStrip`).
- Run 4 is listed below.

What the screenshots showed, beyond the checks:
- Lists, tables, code with its language and Copy, bold, and headings are drawn, never raw.
- The chart is in the reply. The CSV downloads and holds the months.
- The template card opens the coffee shop's own questions. The review counts the jobs, and the project opens on the summary.
- Stop ends a long essay and leaves the box usable.

## Private models (Kirill 2026-11-28: "public models + private/abliterated models", venice.ai, dphn.ai, NEAR / Phala TEE)

Checked 2026-11-28:
- OpenRouter's Messages endpoint, the one the Studio already uses, takes open models with tool calling.
- A request can be held to one provider. GLM 5.3 Flash held to `near-ai` (Intel TDX plus NVIDIA confidential computing) called a tool
  in 3 s.
- On OpenRouter today, with tools:
  - NEAR AI serves GLM 5.3 Flash, Qwen 3.8 27B, DeepSeek V4.1 Flash and gpt-oss-120b.
  - Venice serves about fifteen, among them DeepSeek V4 and V4.1, GLM 5.2 and 5.3, Gemma 4, Kimi K2.6 and Qwen 3.8.
  - The Dolphin "Venice Edition" (dphn's model) has no tool calling, so it cannot run the Studio.

Built:
- A fourth field on `ENGINE_MODEL_CHOICES` makes a model private: `z-ai/glm-5.3-flash|GLM 5.3 Flash|0.5|near-ai` (several providers joined
  with `+`).
- Every request for that model goes only to those providers, with no fallback, zero data retention and no training
  (`core/engine/models.ts` `providerOf`).
- A private model never uses the web plugin, which would send the member's words to OpenRouter's search provider. It reads links with
  `web_fetch` from our own server.
- The picker marks it **Private** and says it runs on sealed hardware, is not kept or trained on, and has no web search.
- Tested in `core/engine/__tests__/private-models.test.ts`.
- Rate-limited at its provider (a 429; OpenRouter shares one allowance for NEAR AI's GLM across its users), it is asked again on the
  same provider after 1.5 s and 4 s. Every round of the turn gets its own two retries. Before 2026-12-04 the count was spent once
  per turn, so a short spike before the website was made left the final round with no retry, and the member read "stopped partway".
  When the retries run out the member reads, in plain words, that the model is busy, that what was already done is kept, and to pick
  another model or ask again (`converse-rate-limit.test.ts`).

Scored:
- GLM 5.3 Flash held to NEAR AI passed the 28 Studio evals, **28/28**: template card, questions, cut, pieces, code, files, pictures,
  memory, and plan edits.
- It is slower than Haiku: 10 to 120 s a turn against Haiku's 3 to 25 s.
- Research comes from the pages it reads, not a search.

What this is not:
- Through OpenRouter, OpenRouter itself reads the request before the sealed server does, and the TEE's attestation does not come back to
  us. "Private" here is a no-retention route to sealed hardware, not proof we check.
- Verifiable end-to-end privacy needs a direct NEAR AI or Phala key, an OpenAI-style adapter, and a check of their attestation and signed
  responses.
- Abliterated (uncensored) models are only reached that way. They answer harmful requests by design. Offering them to business users is a
  legal and safety decision (OpenRouter's terms make us answerable for outputs; the Online Safety Act may apply where output is shared), not
  an engineering one.
- **On in prod since 2026-11-28** (Rohit): `z-ai/glm-5.3-flash|GLM 5.3 Flash (private)|0.5|near-ai` at the end of `ENGINE_MODEL_CHOICES`, so
  Haiku stays the default. The prod key's request under the lock (NEAR AI only, zero retention, no training) answered with a tool call in 5 s.
